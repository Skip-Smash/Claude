// ===== Spellogica, schermwissels en hoofdlus =====

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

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
    this.invOpen = false; this.invSel = null;
    this.shopOpen = false; this.shopSel = null; this.shopMerchant = null;
    this.spawnT = 1;
    this.nightAnnounced = false;
    this.hungerWarned = false;
    this.fullWarnT = 0;
    this.autosaveT = AUTOSAVE_INTERVAL;
    this.savedFlash = 0;
    this.hintT = fresh ? 30 : 10;
    if (!fresh) return; // bij laden vult loadGame() de rest in

    for (let i = 0; i < 4; i++) this.spawn(900 + i * 450, i % 2 ? 'zwijn' : 'wolf');
    this.msg('Overleef! Eet elke dag ' + MEAT_PER_DAY + ' stukken vlees en drink ' + WATER_PER_DAY + ' glas water.', COL.parchment);
    this.msg('Versla wolven en zwijnen voor vlees. Water haal je bij een put [E].', COL.parchment);
  }

  get isNight() { return this.time >= NIGHT_START; }

  darkness() {
    const t = this.time;
    if (t < NIGHT_START - 0.05) return 0;
    if (t < NIGHT_START + 0.04) return (t - (NIGHT_START - 0.05)) / 0.09;
    if (t < 0.96) return 1;
    return 1 - (t - 0.96) / 0.04;
  }

  msg(text, color = COL.white) {
    this.messages.push({ text, color, t: 6 });
    if (this.messages.length > 6) this.messages.shift();
  }

  difficulty(x) { return 1 + (x / WORLD_W) * 1.5 + (this.day - 1) * 0.08; }

  spawn(x, type, giant = false) {
    const c = new Creature(type, x, this.difficulty(x) * (type === 'skelet' ? 1.1 : 1), this.world, giant);
    this.creatures.push(c);
    return c;
  }

  textFx(text, x, y, color) { this.particles.push({ kind: 'text', text, x, y, vy: -50, t: 1, color }); }

  burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      this.particles.push({ kind: 'dot', x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, t: 0.6 + Math.random() * 0.4, color });
    }
  }

  save() {
    if (this.player.dead) return;
    if (saveGame(this)) this.savedFlash = 2;
    else this.msg('Opslaan mislukt (browser blokkeert opslag).', COL.red);
    this.autosaveT = AUTOSAVE_INTERVAL;
  }

  toMenu() {
    this.save();
    this.closePanels();
    openMenu();
  }

  closePanels() {
    this.invOpen = false; this.invSel = null;
    this.shopOpen = false; this.shopSel = null;
  }

  // ---- Eten / drinken / uitrusten ----
  consume(id, slot) {
    const p = this.player;
    const ok = slot !== undefined ? p.inv.removeAt(slot) : p.inv.remove(id);
    if (!ok) {
      const what = { vlees: 'Je hebt geen vlees!', water: 'Je hebt geen water! Zoek een put.', drank_genezing: 'Je hebt geen genezingsdrank.' };
      this.msg(what[id] || 'Je hebt dat niet.', COL.red);
      return;
    }
    const it = ITEMS[id];
    if (it.heal) {
      p.hp = Math.min(p.maxHp, p.hp + it.heal);
      this.textFx('+' + it.heal, p.x + p.w / 2, p.y - 10, COL.green);
    }
    if (it.buff) {
      p.buffs[it.buff] = it.duration;
      this.msg('Je voelt je sterk! ' + it.duration + ' seconden meer schade.', '#ffb04a');
    }
    if (it.meat) {
      this.eaten++;
      this.msg('Vlees gegeten (' + this.eaten + '/' + MEAT_PER_DAY + ')', this.eaten >= MEAT_PER_DAY ? COL.green : COL.white);
    } else if (id === 'water') {
      this.drunk++;
      this.msg('Water gedronken (' + this.drunk + '/' + WATER_PER_DAY + ')', this.drunk >= WATER_PER_DAY ? COL.green : COL.white);
    } else if (!it.buff) {
      this.msg(it.name + (it.type === 'food' ? ' gegeten' : ' gedronken'));
    }
  }

  useSlot(i) {
    const p = this.player, s = p.inv.slots[i];
    if (!s) return;
    const it = ITEMS[s.id];
    if (it.type === 'food' || it.type === 'drink' || it.type === 'potion') { this.consume(s.id, i); return; }
    const key = { weapon: 'weapon', armor: 'armor', shield: 'shield', boots: 'boots' }[it.type];
    const old = p[key];
    p[key] = s.id;
    p.inv.slots[i] = old ? { id: old, n: 1 } : null;
    this.msg(it.name + ' uitgerust', nameColor(p[key]));
    if (it.type === 'boots') this.msg(it.jumps === 3 ? 'Je kunt nu DRIE keer springen!' : 'Je kunt nu dubbel springen! Spring in de lucht nog een keer.', COL.blue);
  }

  // ---- Interactie met putten, kisten en handelaars ----
  nearby() {
    const p = this.player;
    const zone = { x: p.x - 20, y: p.y - 10, w: p.w + 40, h: p.h + 20 };
    return {
      chest: this.world.chests.find(c => !c.open && overlap(zone, c)),
      merchant: this.world.merchants.find(m => overlap(zone, { x: m.x + 15, y: m.y, w: m.w - 30, h: m.h })),
      well: this.world.wells.find(w => overlap(zone, w)),
    };
  }

  interactHint() {
    const { well, chest, merchant } = this.nearby();
    if (chest) return '[E] Kist openen';
    if (merchant) return '[E] Handelen';
    if (well) return well.lastDay < this.day ? '[E] Water putten' : 'Put is leeg tot morgen';
    return null;
  }

  interact() {
    const p = this.player;
    const { well, chest, merchant } = this.nearby();
    if (chest) {
      chest.open = true;
      for (const [id, n] of rollChestLoot(chest.tier, chest.high)) this.drop(id, n, chest.x + chest.w / 2, chest.y);
      this.burst(chest.x + chest.w / 2, chest.y, COL.gold, 16);
      this.msg('Kist geopend!', COL.gold);
    } else if (merchant) {
      this.shopOpen = true; this.shopMerchant = merchant; this.shopSel = null;
    } else if (well) {
      if (well.lastDay < this.day) {
        if (p.inv.add('water', 1) === 0) {
          well.lastDay = this.day;
          this.msg('+1 Glas water', COL.blue);
        } else this.msg('Rugzak vol!', COL.red);
      } else this.msg('Deze put is leeg. Morgen weer vol, of zoek een andere put.', '#bbb');
    }
  }

  drop(id, n, x, y) {
    this.pickups.push({ id, n, x: x - 10, y: y - 20, w: 20, h: 20, vx: (Math.random() - 0.5) * 180, vy: -260, age: 0 });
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
    this.textFx((crit ? 'KRITIEK ' : '') + dmg, c.x + c.w / 2, c.y - 6, crit ? '#ffd24a' : COL.white);
    this.burst(c.x + c.w / 2, c.y + c.h / 2, c.type === 'skelet' ? '#e8e6dc' : '#b03030', 5);
    if (ITEMS[p.weapon].rainbow) for (let i = 0; i < 12; i++) this.burst(c.x + c.w / 2, c.y + c.h / 2, hueHex(i * 30), 1);
    if (c.giant) { c.kbT = 0.08; c.kbVx = p.facing * 120; } // reuzen schuiven bijna niet
    if (c.hp <= 0) this.killCreature(c);
  }

  killCreature(c) {
    c.dead = true;
    this.kills++;
    const cx = c.x + c.w / 2, cy = c.y;
    for (const [id, n, chance] of c.def.drops) {
      if (Math.random() >= chance) continue;
      if (id === 'gear') this.drop(pick(GEAR_BY_TIER[tierAt(c.x)]), 1, cx, cy);
      else this.drop(id, n, cx, cy);
    }
    const k = c.giant ? GIANT.gold : 1;
    this.drop('goud', randInt(c.def.gold[0] * k, c.def.gold[1] * k), cx, cy);
    if (c.giant) {
      // Reuzen: kans op legendarisch, anders altijd topuitrusting
      if (Math.random() < GIANT.legendaryChance) {
        this.drop(pick(LEGENDARY), 1, cx, cy);
        this.msg('De reus liet iets LEGENDARISCHS vallen!', 'rainbow');
      } else this.drop(pick(GEAR_BY_TIER[3]), 1, cx, cy);
      this.drop('vlees', 3, cx, cy);
      this.msg('Je hebt een reus verslagen!', COL.gold);
      for (let i = 0; i < 24; i++) this.burst(cx, cy + c.h / 2, hueHex(i * 15), 1);
    }
    this.burst(cx, cy + c.h / 2, c.type === 'skelet' ? '#e8e6dc' : '#8a2a2a', 14);
    this.gainXp(c.def.xp * (c.giant ? GIANT.xp : 1));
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

  // attacker: het wezen dat aanvalt (of undefined bij honger/dorst)
  hurtPlayer(dmg, attacker) {
    const p = this.player;
    let d;
    if (!attacker) d = dmg; // honger en dorst: daar helpt geen harnas tegen
    else {
      d = Math.max(1, dmg - p.def);
      const fromX = attacker.x + attacker.w / 2;
      const front = Math.sign(fromX - (p.x + p.w / 2)) === p.facing;
      if (p.blocking && front) {
        d = Math.max(0, Math.round(d * (1 - p.block)));
        this.textFx('GEBLOKT', p.x + p.w / 2, p.y - 20, '#c9d0d6');
        this.burst(p.x + p.w / 2 + p.facing * 20, p.y + 25, '#fff2b8', 8);
        if (attacker.state === 'charge') {
          attacker.state = 'chase'; attacker.stun = 1.4; attacker.kbT = 0.2; attacker.kbVx = p.facing * 300;
          this.msg('Het zwijn is versuft!', '#c9d0d6');
        }
        p.kbT = 0.08; p.kbVx = -p.facing * 160;
        p.invuln = 0.5;
      } else {
        p.invuln = 0.7;
        p.kbT = 0.15;
        p.kbVx = Math.sign(p.x + p.w / 2 - fromX || 1) * 320;
        p.vy = -220;
      }
    }
    p.hp -= d;
    if (d > 0) this.textFx('-' + d, p.x + p.w / 2, p.y - 6, '#ff6a5a');
    if (p.hp <= 0) {
      p.hp = 0; p.dead = true;
      deleteSave(); // dood = opslag weg, anders kun je eindeloos vlak voor je dood herladen
      setState('dead');
    }
  }

  // ---- Dagwissel ----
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
      this.msg('Dag ' + prevDay + ' overleefd! Goed gevoed: +20 HP.', COL.green);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
    } else {
      const dmg = mm * HUNGER_DMG + mw * THIRST_DMG;
      const parts = [];
      if (mm) parts.push(mm + ' vlees');
      if (mw) parts.push(mw + ' water');
      this.msg('Honger en dorst! Tekort: ' + parts.join(' en ') + ' (-' + dmg + ' HP)', COL.red);
      this.hurtPlayer(dmg);
    }
    if (!this.player.dead) {
      this.msg('Dag ' + this.day + ' breekt aan. De putten zijn weer vol.', COL.parchment);
      this.save();
    }
  }

  // ---- Update ----
  update(dt) {
    const p = this.player;
    for (const m of this.messages) m.t -= dt;
    this.messages = this.messages.filter(m => m.t > 0);
    this.savedFlash = Math.max(0, this.savedFlash - dt);
    this.hintT = Math.max(0, this.hintT - dt);

    if (this.invOpen || this.shopOpen) {
      if (pressed.Escape || (this.invOpen && (pressed.KeyI || pressed.Tab)) || (this.shopOpen && pressed.KeyE)) this.closePanels();
      return; // spel staat stil terwijl een venster open is (klikken worden in draw() afgehandeld)
    }
    if (pressed.KeyI || pressed.Tab) { this.invOpen = true; this.invSel = null; return; }
    if (pressed.Escape || pressed.Menu) { this.toMenu(); return; }

    // Klikken op HUD-vakjes (computer): eten/drinken of tas openen in plaats van slaan
    if (mouse.clicked && !touch.enabled) {
      for (let i = 0; i < 4; i++) {
        if (inRect(mouse, hotbarRect(i))) {
          mouse.clicked = false;
          if (i === 3) { this.invOpen = true; this.invSel = null; return; }
          this.consume(HOTBAR[i]);
        }
      }
      if (inRect(mouse, MENU_BTN)) return; // wordt in drawHUD afgehandeld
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
    if (p.airJump) { p.airJump = false; this.burst(p.x + p.w / 2, p.y + p.h, p.boots && ITEMS[p.boots].rainbow ? rainbowAt(0) : '#ffffff', 8); }
    if (pressed.Digit1) this.consume('vlees');
    if (pressed.Digit2) this.consume('water');
    if (pressed.Digit3) this.consume('drank_genezing');
    if (pressed.KeyE) this.interact();
    if (pressed.KeyK) this.save();
    this.autosaveT -= dt;
    if (this.autosaveT <= 0) this.save();
    if (this.shopOpen) return;

    if ((pressed.KeyJ || (mouse.clicked && !touch.enabled)) && p.attackCd <= 0 && !p.blocking) {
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
      c.update(dt, p, this.world);
      if (!p.dead && p.invuln <= 0 && c.attackCd <= 0 && c.stun <= 0 && overlap(p, c)) {
        c.attackCd = 1.2;
        this.hurtPlayer(c.dmg, c);
        if (p.dead) return;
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
        if (x < 600 || x > WORLD_W - 200) x = p.x - side * off;
        // Heel soms een reus (nooit vlak bij de start, en maar één tegelijk)
        const giant = x > 1800 && !this.creatures.some(c => c.giant) && Math.random() < 0.05;
        if (x >= 600 && x <= WORLD_W - 200) {
          const c = this.spawn(x, type, giant);
          if (giant) this.msg('Pas op! Er is een REUZEN' + c.def.name.toUpperCase() + ' in de buurt!', '#ff6a5a');
        }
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
        if (it.id === 'goud') {
          p.gold += it.n;
          this.msg('+' + it.n + ' goud', COL.gold);
          it.n = 0;
          continue;
        }
        const left = p.inv.add(it.id, it.n);
        const got = it.n - left;
        if (got > 0) {
          const ti = ITEMS[it.id];
          this.msg('+' + got + ' ' + ti.name + (ti.legendary ? ' (LEGENDARISCH!)' : ''), ti.legendary ? 'rainbow' : COL.white);
          const better = (ti.type === 'weapon' && ti.dmg > ITEMS[p.weapon].dmg) ||
            (ti.type === 'armor' && ti.def > (p.armor ? ITEMS[p.armor].def : 0)) ||
            (ti.type === 'shield' && ti.def > (p.shield ? ITEMS[p.shield].def : 0)) ||
            (ti.type === 'boots' && ti.jumps > (p.boots ? ITEMS[p.boots].jumps : 1));
          if (better) this.msg('Beter dan wat je nu hebt! Open je tas om het te dragen.', COL.gold);
        }
        it.n = left;
        if (left > 0 && this.fullWarnT <= 0) { this.msg('Rugzak vol! Gooi iets weg in je tas.', COL.red); this.fullWarnT = 3; }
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
    let floor = this.world.groundUnder(o.x, o.x + o.w);
    for (const pl of this.world.platforms) {
      if (o.x + o.w > pl.x && o.x < pl.x + pl.w && o.y + o.h <= pl.y + 2 && pl.y < floor) floor = pl.y;
    }
    return floor;
  }

  // ---- Tekenen ----
  draw() {
    drawBackground(ctx, this);
    drawWorld(ctx, this);
    const cam = Math.round(this.camX / PX) * PX;

    for (const it of this.pickups) {
      const bob = it.vy === 0 ? Math.round(Math.sin(it.age * 4) * 1.5) * PX : 0;
      drawItemIcon(ctx, it.id, it.x - cam - 6, it.y - 12 + bob, 32);
    }
    for (const c of this.creatures) {
      if (c.x + c.w > cam - 60 && c.x < cam + W + 60) drawCreature(ctx, c, c.x - cam, c.y);
    }
    drawKnight(ctx, this.player, this.player.x - cam, this.player.y);

    for (const q of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, q.t * 1.5));
      if (q.kind === 'dot') pxRect(ctx, Math.round((q.x - cam) / PX) * PX, Math.round(q.y / PX) * PX, PX, PX, q.color);
      else text(ctx, q.text, q.x - cam, q.y, 16, q.color, 'center', 700);
    }
    ctx.globalAlpha = 1;

    drawNightOverlay(ctx, this);
    if (state !== 'play' && state !== 'dead') return;
    if (state === 'dead') return;
    drawHUD(ctx, this);
    if (state !== 'play') return; // de MENU-knop kan net naar het menu gegaan zijn
    drawTouchControls(ctx, this);
    if (this.invOpen) drawInventory(ctx, this);
    if (this.shopOpen) drawShop(ctx, this);
  }
}

// ===== Schermen =====
let state = 'welcome';
let stateT = 0;
let game = null;

function setState(s) {
  state = s;
  stateT = 0;
  if (s !== 'profiles') hideInput();
  if (s === 'menu') { menuUI.save = readSave(); menuUI.sel = 0; }
}

function frame(dt) {
  stateT += dt;
  const anyInput = Object.keys(pressed).length > 0 || mouse.clicked;
  if (state === 'welcome') {
    drawWelcome(ctx, stateT);
    if (stateT > 0.8 && anyInput) { mouse.clicked = false; currentPlayer ? openMenu() : openProfiles(); }
  } else if (state === 'profiles') {
    drawProfiles(ctx, dt);
  } else if (state === 'menu') {
    drawMenu(ctx, dt);
  } else if (state === 'rules') {
    drawRules(ctx, dt);
  } else if (state === 'play') {
    game.update(dt);
    if (state === 'play') game.draw();
  } else if (state === 'dead') {
    game.draw();
    ctx.fillStyle = 'rgba(20,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
    titleText(ctx, 'Je bent gesneuveld', W / 2, 190, 56, '#e8452c', '#2a0606');
    text(ctx, currentPlayer + ' overleefde tot dag ' + game.day + ' en bereikte level ' + game.player.level + '.', W / 2, 260, 22, COL.white, 'center', 600);
    text(ctx, 'Verslagen wezens: ' + game.kills, W / 2, 295, 20, COL.parchment, 'center');
    if (stateT > 1 && button(ctx, { x: W / 2 - 150, y: 340, w: 300, h: 56 }, 'Naar het menu')) openMenu();
    if (stateT > 1 && (pressed.Enter || pressed.KeyR)) openMenu();
  }
  drawConfirm(ctx);
}

// ===== Invoer =====
addEventListener('keydown', e => {
  if (e.target === nameInput) return; // typen in het naamveld
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.right = false; });
// Opslaan bij sluiten of wegklikken van het tabblad
addEventListener('pagehide', () => { if (state === 'play') saveGame(game); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') saveGame(game); });

function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (W / r.width);
  mouse.y = (e.clientY - r.top) * (H / r.height);
}
canvas.addEventListener('mousemove', toCanvas);
canvas.addEventListener('mousedown', e => {
  toCanvas(e);
  if (e.button === 0) mouse.clicked = true;
  if (e.button === 2) mouse.right = true;
});
addEventListener('mouseup', e => { if (e.button === 2) mouse.right = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault()); // rechtermuisknop = blokkeren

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
// Pas starten als alle scripts (en het lettertype) geladen zijn
addEventListener('load', () => {
  const start = () => { last = performance.now(); requestAnimationFrame(loop); };
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load(font(20)), new Promise(r => setTimeout(r, 1500))]).then(start, start);
  } else start();
});
