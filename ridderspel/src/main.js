// ===== Spellogica en hoofdlus =====

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class Game {
  constructor(seed = (Math.random() * 1e9) | 0, fresh = true) {
    this.world = new World(seed);
    this.player = new Player();
    this.creatures = [];
    this.pickups = [];
    this.particles = [];
    this.messages = [];
    this.camX = 0;
    this.day = 1;
    this.time = 0.05;
    this.eaten = 0;
    this.drunk = 0;
    this.kills = 0;
    this.invOpen = false;
    this.spawnT = 1;
    this.nightAnnounced = false;
    this.hungerWarned = false;
    this.fullWarnT = 0;
    this.autosaveT = AUTOSAVE_INTERVAL;
    this.savedFlash = 0;
    this.invSelected = -1;
    if (!fresh) return; // bij laden vult loadGame() de rest in

    for (let i = 0; i < 4; i++) this.spawn(800 + i * 450, i % 2 ? 'zwijn' : 'wolf');
    this.msg('Overleef! Eet elke dag ' + MEAT_PER_DAY + ' stukken vlees en drink ' + WATER_PER_DAY + ' glas water.', '#f3e3b5');
    this.msg('Versla wolven en zwijnen voor vlees. Water haal je bij een put [E].', '#f3e3b5');
  }

  get isNight() { return this.time >= NIGHT_START; }

  darkness() {
    const t = this.time;
    if (t < NIGHT_START - 0.05) return 0;
    if (t < NIGHT_START + 0.04) return (t - (NIGHT_START - 0.05)) / 0.09;
    if (t < 0.96) return 1;
    return 1 - (t - 0.96) / 0.04;
  }

  msg(text, color = '#fff') {
    this.messages.push({ text, color, t: 6 });
    if (this.messages.length > 6) this.messages.shift();
  }

  difficulty(x) {
    return 1 + (x / WORLD_W) * 1.5 + (this.day - 1) * 0.08;
  }

  spawn(x, type) {
    this.creatures.push(new Creature(type, x, this.difficulty(x) * (type === 'skelet' ? 1.1 : 1)));
  }

  textFx(text, x, y, color) {
    this.particles.push({ kind: 'text', text, x, y, vy: -50, t: 1, color });
  }

  burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      this.particles.push({ kind: 'dot', x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, t: 0.6 + Math.random() * 0.4, color });
    }
  }

  // ---- Eten / drinken / uitrusten ----
  consume(id, slot) {
    const p = this.player;
    const ok = slot !== undefined ? p.inv.removeAt(slot) : p.inv.remove(id);
    if (!ok) { this.msg(id === 'vlees' ? 'Je hebt geen vlees!' : 'Je hebt geen water! Zoek een put.', '#ff8a7a'); return; }
    const it = ITEMS[id];
    p.hp = Math.min(p.maxHp, p.hp + it.heal);
    if (id === 'vlees') {
      this.eaten++;
      this.msg('Vlees gegeten (' + this.eaten + '/' + MEAT_PER_DAY + ')', this.eaten >= MEAT_PER_DAY ? '#6fdc6f' : '#fff');
    } else {
      this.drunk++;
      this.msg('Water gedronken (' + this.drunk + '/' + WATER_PER_DAY + ')', this.drunk >= WATER_PER_DAY ? '#6fdc6f' : '#fff');
    }
    this.textFx('+' + it.heal, p.x + p.w / 2, p.y - 10, '#6fdc6f');
  }

  useSlot(i) {
    const p = this.player, s = p.inv.slots[i];
    if (!s) return;
    const it = ITEMS[s.id];
    if (it.type === 'food' || it.type === 'drink') this.consume(s.id, i);
    else if (it.type === 'weapon') {
      const old = p.weapon;
      p.weapon = s.id;
      p.inv.slots[i] = { id: old, n: 1 };
      this.msg(it.name + ' uitgerust (schade ' + it.dmg + ')', '#c9a227');
    } else if (it.type === 'armor') {
      const old = p.armor;
      p.armor = s.id;
      p.inv.slots[i] = old ? { id: old, n: 1 } : null;
      this.msg(it.name + ' aangetrokken (verdediging ' + it.def + ')', '#c9a227');
    }
  }

  // ---- Interactie met putten en kisten ----
  nearby() {
    const p = this.player;
    const zone = { x: p.x - 20, y: p.y - 10, w: p.w + 40, h: p.h + 20 };
    const well = this.world.wells.find(w => overlap(zone, w));
    const chest = this.world.chests.find(c => !c.open && overlap(zone, c));
    return { well, chest };
  }

  interactHint() {
    const { well, chest } = this.nearby();
    if (chest) return '[E] Kist openen';
    if (well) return well.lastDay < this.day ? '[E] Water putten' : 'Put is leeg tot morgen';
    return null;
  }

  interact() {
    const p = this.player;
    const { well, chest } = this.nearby();
    if (chest) {
      chest.open = true;
      const pool = GEAR_BY_TIER[chest.tier];
      const gear = pool[Math.floor(Math.random() * pool.length)];
      this.drop(gear, 1, chest.x + chest.w / 2, chest.y);
      if (Math.random() < 0.6) this.drop('vlees', 1 + Math.floor(Math.random() * 2), chest.x + chest.w / 2, chest.y);
      this.burst(chest.x + chest.w / 2, chest.y, '#e0b532', 16);
      this.msg('Kist geopend!', '#e0b532');
    } else if (well) {
      if (well.lastDay < this.day) {
        if (p.inv.add('water', 1) === 0) {
          well.lastDay = this.day;
          this.msg('+1 Glas water', '#7fc4ff');
        } else this.msg('Inventaris vol!', '#ff8a7a');
      } else this.msg('Deze put is leeg. Morgen weer vol, of zoek een andere put.', '#bbb');
    }
  }

  drop(id, n, x, y) {
    this.pickups.push({ id, n, x: x - 10, y: y - 20, w: 20, h: 20, vx: (Math.random() - 0.5) * 160, vy: -260, age: 0 });
  }

  // ---- Gevecht ----
  hitCreature(c) {
    const p = this.player;
    const crit = Math.random() < 0.1;
    const dmg = Math.round(p.dmg * (crit ? 1.6 : 1) * (0.9 + Math.random() * 0.2));
    c.hp -= dmg;
    c.hurt = 0.18;
    c.kbT = 0.18; c.kbVx = p.facing * 280;
    if (c.state === 'charge') c.state = 'chase';
    this.textFx((crit ? 'KRITIEK ' : '') + dmg, c.x + c.w / 2, c.y - 6, crit ? '#ffd24a' : '#fff');
    this.burst(c.x + c.w / 2, c.y + c.h / 2, c.type === 'skelet' ? '#e8e6dc' : '#b03030', 5);
    if (c.hp <= 0) this.killCreature(c);
  }

  killCreature(c) {
    c.dead = true;
    this.kills++;
    const cx = c.x + c.w / 2, cy = c.y;
    for (const [id, n, chance] of c.def.drops) {
      if (Math.random() >= chance) continue;
      if (id === 'gear') {
        const pool = GEAR_BY_TIER[tierAt(c.x)];
        this.drop(pool[Math.floor(Math.random() * pool.length)], 1, cx, cy);
      } else this.drop(id, n, cx, cy);
    }
    this.burst(cx, cy + c.h / 2, c.type === 'skelet' ? '#e8e6dc' : '#8a2a2a', 14);
    this.gainXp(c.def.xp);
  }

  gainXp(n) {
    const p = this.player;
    p.xp += n;
    this.textFx('+' + n + ' XP', p.x + p.w / 2, p.y - 24, '#d9b23a');
    while (p.xp >= p.xpNeeded()) {
      p.xp -= p.xpNeeded();
      p.level++;
      p.maxHp += 10;
      p.hp = p.maxHp;
      this.msg('LEVEL ' + p.level + '! Meer HP en schade.', '#ffd24a');
      this.burst(p.x + p.w / 2, p.y + p.h / 2, '#ffd24a', 24);
    }
  }

  hurtPlayer(dmg, fromX, ignoreArmor = false) {
    const p = this.player;
    const d = ignoreArmor ? dmg : Math.max(1, dmg - p.def);
    p.hp -= d;
    this.textFx('-' + d, p.x + p.w / 2, p.y - 6, '#ff6a5a');
    if (fromX !== undefined) {
      p.invuln = 0.7;
      p.kbT = 0.15;
      p.kbVx = Math.sign(p.x + p.w / 2 - fromX || 1) * 320;
      p.vy = -220;
    }
    if (p.hp <= 0) {
      p.hp = 0; p.dead = true;
      state = 'dead';
      deadTime = 0;
      deleteSave(); // dood = opslag weg, anders kun je eindeloos vlak voor je dood herladen
    }
  }

  // ---- Dagwissel ----
  save() {
    if (this.player.dead) return;
    if (saveGame(this)) this.savedFlash = 2;
    else this.msg('Opslaan mislukt (browser blokkeert opslag).', '#ff8a7a');
    this.autosaveT = AUTOSAVE_INTERVAL;
  }

  endOfDay() {
    const mm = Math.max(0, MEAT_PER_DAY - this.eaten);
    const mw = Math.max(0, WATER_PER_DAY - this.drunk);
    const prevDay = this.day;
    this.day++;
    this.eaten = 0; this.drunk = 0;
    this.nightAnnounced = false; this.hungerWarned = false;

    for (const c of this.creatures) {
      if (c.type === 'skelet') { c.dead = true; this.burst(c.x + c.w / 2, c.y + c.h / 2, '#e8e6dc', 8); }
    }

    if (mm === 0 && mw === 0) {
      this.msg('Dag ' + prevDay + ' overleefd! Goed gevoed: +20 HP.', '#6fdc6f');
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
    } else {
      const dmg = mm * HUNGER_DMG + mw * THIRST_DMG;
      const parts = [];
      if (mm) parts.push(mm + ' vlees');
      if (mw) parts.push(mw + ' water');
      this.msg('Honger en dorst! Tekort: ' + parts.join(' en ') + ' (-' + dmg + ' HP)', '#ff6a5a');
      this.hurtPlayer(dmg, undefined, true);
    }
    if (!this.player.dead) {
      this.msg('Dag ' + this.day + ' breekt aan. De putten zijn weer vol.', '#f3e3b5');
      this.save();
    }
  }

  // ---- Update ----
  update(dt) {
    const p = this.player;
    if (pressed.KeyI || pressed.Tab) { this.invOpen = !this.invOpen; this.invSelected = -1; }
    for (const m of this.messages) m.t -= dt;
    this.savedFlash = Math.max(0, this.savedFlash - dt);
    this.messages = this.messages.filter(m => m.t > 0);

    if (this.invOpen) {
      if (mouse.clicked) inventoryClick(this);
      if (pressed.Escape) this.invOpen = false;
      return; // spel staat stil terwijl de inventaris open is
    }

    // Tijd
    this.time += dt / DAY_LENGTH;
    if (this.time >= 1) { this.time -= 1; this.endOfDay(); if (p.dead) return; }
    if (this.isNight && !this.nightAnnounced) {
      this.nightAnnounced = true;
      this.msg('De nacht valt... skeletten komen uit de grond.', '#a9b6ff');
    }
    if (this.time > 0.55 && !this.hungerWarned && (this.eaten < MEAT_PER_DAY || this.drunk < WATER_PER_DAY)) {
      this.hungerWarned = true;
      const need = [];
      if (this.eaten < MEAT_PER_DAY) need.push((MEAT_PER_DAY - this.eaten) + ' vlees');
      if (this.drunk < WATER_PER_DAY) need.push((WATER_PER_DAY - this.drunk) + ' water');
      this.msg('Let op: je hebt vandaag nog ' + need.join(' en ') + ' nodig!', '#ffb04a');
    }

    // Speler
    p.update(dt, this.world);
    if (pressed.Digit1) this.consume('vlees');
    if (pressed.Digit2) this.consume('water');
    if (pressed.KeyE) this.interact();
    if (pressed.KeyK) this.save();
    this.autosaveT -= dt;
    if (this.autosaveT <= 0) this.save();

    if ((pressed.KeyJ || (mouse.clicked && !touch.enabled)) && p.attackCd <= 0) {
      p.attackT = 0.25; p.attackCd = 0.42; p.swingId++;
    }
    if (p.attackT > 0) {
      p.attackT -= dt;
      const prog = 1 - p.attackT / 0.25;
      if (prog > 0.15 && prog < 0.85) {
        const box = p.attackBox();
        for (const c of this.creatures) {
          if (!c.dead && c.lastSwing !== p.swingId && overlap(box, c)) {
            c.lastSwing = p.swingId;
            this.hitCreature(c);
          }
        }
      }
      if (p.attackT < 0) p.attackT = 0;
    }

    // Wezens
    for (const c of this.creatures) {
      if (c.dead) continue;
      c.update(dt, p);
      if (!p.dead && p.invuln <= 0 && c.attackCd <= 0 && overlap(p, c)) {
        c.attackCd = 1.2;
        this.hurtPlayer(c.dmg, c.x + c.w / 2);
      }
    }
    this.creatures = this.creatures.filter(c => !c.dead && Math.abs(c.x - p.x) < 2600);

    // Nieuwe wezens laten verschijnen
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 2.5;
      const near = this.creatures.filter(c => Math.abs(c.x - p.x) < 1600).length;
      const target = this.isNight ? 8 : 6;
      if (near < target) {
        let type;
        if (this.isNight) type = Math.random() < 0.6 ? 'skelet' : (Math.random() < 0.5 ? 'wolf' : 'zwijn');
        else type = Math.random() < 0.6 ? 'wolf' : 'zwijn';
        const side = Math.random() < 0.5 ? -1 : 1;
        const off = 650 + Math.random() * 700;
        let x = p.x + side * off;
        if (x < 400 || x > WORLD_W - 100) x = p.x - side * off;
        if (x >= 400 && x <= WORLD_W - 100) this.spawn(x, type);
      }
    }

    // Buit oprapen
    this.fullWarnT -= dt;
    for (const it of this.pickups) {
      it.age += dt;
      it.vy += GRAVITY * dt;
      it.x += it.vx * dt; it.vx *= 0.96;
      it.y += it.vy * dt;
      const floor = this.floorBelow(it);
      if (it.y + it.h >= floor) { it.y = floor - it.h; it.vy = 0; it.vx = 0; }
      if (it.age > 0.4 && overlap(p, it)) {
        const left = p.inv.add(it.id, it.n);
        const got = it.n - left;
        if (got > 0) {
          this.msg('+' + got + ' ' + ITEMS[it.id].name, '#fff');
          const ti = ITEMS[it.id];
          if ((ti.type === 'weapon' && ti.dmg > ITEMS[p.weapon].dmg) ||
              (ti.type === 'armor' && ti.def > p.def)) {
            this.msg('Beter dan wat je nu hebt! Open je inventaris [I] om het uit te rusten.', '#c9a227');
          }
        }
        it.n = left;
        if (left > 0 && this.fullWarnT <= 0) { this.msg('Inventaris vol!', '#ff8a7a'); this.fullWarnT = 3; }
      }
    }
    this.pickups = this.pickups.filter(it => it.n > 0);

    // Effecten
    for (const q of this.particles) {
      q.t -= dt;
      if (q.kind === 'dot') { q.vy += GRAVITY * 0.6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      else q.y += q.vy * dt;
    }
    this.particles = this.particles.filter(q => q.t > 0);

    // Camera
    const target = Math.max(0, Math.min(WORLD_W - W, p.x + p.w / 2 - W / 2 + p.facing * 60));
    this.camX += (target - this.camX) * Math.min(1, dt * 5);
  }

  floorBelow(o) {
    let floor = GROUND_Y;
    for (const pl of this.world.platforms) {
      if (o.x + o.w > pl.x && o.x < pl.x + pl.w && o.y + o.h <= pl.y + 2 && pl.y < floor) floor = pl.y;
    }
    for (const c of this.world.chests) {
      if (o.x + o.w > c.x && o.x < c.x + c.w && o.y + o.h <= c.y + 2 && c.y < floor && c.y < GROUND_Y - 31) floor = c.y + c.h;
    }
    return floor;
  }

  // ---- Tekenen ----
  draw() {
    drawBackground(ctx, this);
    drawWorld(ctx, this);
    const cam = this.camX;

    for (const it of this.pickups) {
      const bob = it.vy === 0 ? Math.sin(it.age * 4) * 2 : 0;
      ctx.fillStyle = 'rgba(255,240,180,0.25)';
      ctx.beginPath(); ctx.arc(it.x - cam + 10, it.y + 10 + bob, 14, 0, Math.PI * 2); ctx.fill();
      drawItemIcon(ctx, it.id, it.x - cam - 2, it.y - 2 + bob, 24);
    }
    for (const c of this.creatures) {
      if (c.x + c.w > cam - 50 && c.x < cam + W + 50) drawCreature(ctx, c, c.x - cam, c.y);
    }
    drawKnight(ctx, this.player, this.player.x - cam, this.player.y);

    for (const q of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, q.t * 1.5));
      if (q.kind === 'dot') { ctx.fillStyle = q.color; ctx.fillRect(q.x - cam, q.y, 4, 4); }
      else {
        ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText(q.text, q.x - cam + 1, q.y + 1);
        ctx.fillStyle = q.color; ctx.fillText(q.text, q.x - cam, q.y);
        ctx.textAlign = 'left';
      }
    }
    ctx.globalAlpha = 1;

    drawNightOverlay(ctx, this);
    drawHUD(ctx, this);
    drawTouchControls(ctx, this);
    if (this.invOpen) drawInventory(ctx, this);
  }
}

// ===== Schermen =====
let state = 'start';
let game = null;
let deadTime = 0;
const NEW_GAME_BTN = { x: W / 2 - 110, y: 462, w: 220, h: 42 };

function drawTitle(title, lines) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 54px serif';
  ctx.fillText(title, W / 2, 170);
  ctx.font = '17px sans-serif'; ctx.fillStyle = '#fff';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 230 + i * 28));
  ctx.textAlign = 'left';
}

const menuBg = new Game();
let savedData = readSave();

function startNew() { deleteSave(); game = new Game(); state = 'play'; game.save(); }

function frame(dt) {
  if (state === 'start') {
    menuBg.time = (menuBg.time + dt / 60) % 1;
    menuBg.camX = (menuBg.camX + dt * 40) % (WORLD_W - W);
    drawBackground(ctx, menuBg);
    drawWorld(ctx, menuBg);
    drawTitle('De Laatste Ridder', [
      'Versla wezens, vind betere wapens en harnassen, en overleef.',
      'Elke dag moet je ' + MEAT_PER_DAY + ' stukken vlees eten en ' + WATER_PER_DAY + ' glas water drinken.',
      'Lukt dat niet, dan verlies je HP bij zonsopgang.',
      '',
      ...(touch.enabled ? [] : [
        'A/D lopen · W/Spatie springen · J of klik aanvallen',
        'E put/kist gebruiken · I inventaris · 1 eten · 2 drinken',
        '',
      ]),
      ...(savedData
        ? [(touch.enabled ? 'Tik' : 'ENTER') + ': verder spelen (dag ' + savedData.day + ', level ' + savedData.player.level + ', opgeslagen ' + saveAgeText(savedData.savedAt) + ')',
           touch.enabled ? '' : 'N: nieuw spel (je opgeslagen spel wordt gewist)']
        : [touch.enabled ? 'Tik om te beginnen' : 'Druk op ENTER of klik om te beginnen']),
    ]);
    const showNewBtn = touch.enabled && savedData;
    if (showNewBtn) {
      const r = NEW_GAME_BTN;
      panel(ctx, r.x, r.y, r.w, r.h, 0.85);
      ctx.fillStyle = '#ff8a7a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Nieuw spel (wist opslag)', W / 2, r.y + 27); ctx.textAlign = 'left';
    }
    const tapNew = showNewBtn && mouse.clicked && inRect(mouse, NEW_GAME_BTN);
    if ((pressed.KeyN && savedData) || tapNew) startNew();
    else if (pressed.Enter || mouse.clicked) {
      if (savedData) { game = loadGame(savedData); state = 'play'; }
      else startNew();
    }
  } else if (state === 'play') {
    game.update(dt);
    game.draw();
  } else if (state === 'dead') {
    game.draw();
    drawTitle('Je bent gesneuveld', [
      'Je overleefde tot dag ' + game.day + ' en bereikte level ' + game.player.level + '.',
      'Verslagen wezens: ' + game.kills,
      '',
      touch.enabled ? 'Tik om opnieuw te beginnen' : 'Druk op R om opnieuw te beginnen',
    ]);
    deadTime += dt;
    // Kleine wachttijd, zodat je niet per ongeluk meteen doorklikt
    if (pressed.KeyR || (mouse.clicked && deadTime > 1)) { savedData = null; startNew(); }
  }
}

// ===== Invoer =====
addEventListener('keydown', e => {
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// Opslaan bij sluiten of wegklikken van het tabblad
addEventListener('pagehide', () => { if (state === 'play') saveGame(game); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') saveGame(game); });
function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (W / r.width);
  mouse.y = (e.clientY - r.top) * (H / r.height);
}
canvas.addEventListener('mousemove', toCanvas);
canvas.addEventListener('mousedown', e => { toCanvas(e); if (e.button === 0) mouse.clicked = true; });

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (isPortrait()) drawRotateHint(); // spel staat stil tot de telefoon gedraaid is
  else frame(dt);
  for (const k in pressed) delete pressed[k];
  mouse.clicked = false;
  requestAnimationFrame(loop);
}
// Pas starten als alle scripts geladen zijn (online kan touch.js later binnenkomen)
addEventListener("load", () => { last = performance.now(); requestAnimationFrame(loop); });
