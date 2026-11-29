// ===== Schermen buiten het spel: welkom, spelerskeuze, hoofdmenu, regels =====

// Achtergrondwereld die langzaam voorbij schuift in de menu's
const bgScene = {
  world: null, camX: 600, time: 0.3, day: 1, isNight: false,
  darkness() { return 0; },
  update(dt) {
    if (!this.world) this.world = new World(777);
    this.camX = (this.camX + dt * 35) % (WORLD_W - W - 200);
  },
};

// Een ridder om te tonen (zelfde velden als de speler, zodat drawKnight hem kan tekenen)
function showKnight(armor = 'harnas_plaat', shield = 'schild_ridder', weapon = 'zwaard_staal') {
  return { w: 28, h: 56, facing: 1, armor, shield, weapon, attackT: 0, blocking: false, onGround: true, vx: 0, walkAnim: 0, invuln: 0 };
}
const heroKnight = showKnight();

// ---------- Welkomstscherm ----------
const embers = [];
function drawTorch(ctx, x, y, t) {
  pxRect(ctx, x - 3, y, 9, 42, OUTLINE);
  pxRect(ctx, x, y + 3, 3, 36, '#6b4428');
  pxRect(ctx, x - 6, y - 3, 15, 6, OUTLINE);
  pxRect(ctx, x - 3, y - 3, 9, 3, '#8a8f96');
  const f = Math.floor(t * 10) % 3;
  const flame = [[0, -21, 3, 6, '#fff2b8'], [-3, -15, 9, 12, '#ffd23a'], [-6, -9 - f * 3, 15, 9 + f * 3, '#f08a24'], [-3, -27 + f * 3, 6, 6, '#e8452c']];
  for (const [dx, dy, w, h, c] of flame) pxRect(ctx, x + dx, y + dy, w, h, c);
  const g = ctx.createRadialGradient(x + 1, y - 12, 4, x + 1, y - 12, 90);
  g.addColorStop(0, 'rgba(255,170,60,0.28)'); g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 90, y - 102, 180, 180);
  if (Math.random() < 0.15) embers.push({ x: x + Math.random() * 6 - 3, y: y - 24, vy: -30 - Math.random() * 30, vx: Math.random() * 16 - 8, t: 1.5 });
}

function drawCastle(ctx, cx, base, col, windowCol) {
  ctx.fillStyle = col;
  const block = (x, y, w, h) => ctx.fillRect(cx + x, base - y - h, w, h);
  block(-150, 0, 300, 90);                     // muur
  for (let i = -150; i < 150; i += 18) block(i, 90, 9, 12);
  block(-190, 0, 60, 150); block(130, 0, 60, 150); // torens
  for (const tx of [-190, 130]) for (let i = 0; i < 60; i += 15) block(tx + i, 150, 9, 12);
  block(-36, 0, 72, 190);                      // hoofdtoren
  for (let i = -36; i < 36; i += 15) block(i, 190, 9, 12);
  block(-3, 202, 3, 30);                       // vlaggenstok
  ctx.fillStyle = '#b83a2e'; ctx.fillRect(cx, base - 232, 24, 12);
  ctx.fillStyle = windowCol;
  for (const [x, y] of [[-172, 100], [148, 100], [-12, 130], [6, 130], [-90, 40], [84, 40]]) ctx.fillRect(cx + x, base - y, 6, 12);
  ctx.fillStyle = '#0a0806'; ctx.fillRect(cx - 18, base - 48, 36, 48); // poort
}

function drawWelcome(ctx, t) {
  // nachtlucht in banden
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = mixColor('#0a0f2e', '#3a2a5a', i / 13);
    ctx.fillRect(0, Math.floor(i * 400 / 14), W, Math.ceil(400 / 14) + 1);
  }
  for (let i = 0; i < 90; i++) {
    const tw = (Math.sin(t * 2 + i * 1.7) + 1) / 2;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + tw * 0.7) + ')';
    ctx.fillRect(Math.round(((i * 137.5) % W) / PX) * PX, Math.round(((i * 71.3) % 330) / PX) * PX, PX, PX);
  }
  drawBaked(ctx, getMoon(), 760, 60, PX * 2);

  drawCastle(ctx, W / 2, 400, '#141228', '#ffd27a');
  // heuvel en grond
  ctx.fillStyle = '#1b2a1e';
  for (let x = 0; x < W; x += 6) {
    const y = Math.round((392 + Math.sin(x * 0.012) * 10) / PX) * PX;
    ctx.fillRect(x, y, 6, H - y);
  }
  ctx.fillStyle = '#122016'; ctx.fillRect(0, 456, W, H - 456);

  // perkamenten bord met de tekst
  const fade = Math.min(1, t / 1.2);
  ctx.globalAlpha = fade;
  const pr = { x: W / 2 - 300, y: 40, w: 600, h: 190 };
  parchment(ctx, pr.x, pr.y, pr.w, pr.h);
  text(ctx, 'Welkom bij', W / 2, pr.y + 46, 26, '#5a3a1e', 'center', 600, false);
  titleText(ctx, 'De Laatste Ridder', W / 2, pr.y + 112, 58);
  // sierlijn
  pxRect(ctx, W / 2 - 170, pr.y + 134, 340, PX, '#8a6414');
  pxRect(ctx, W / 2 - 6, pr.y + 128, 12, 15, '#8a6414');
  pxRect(ctx, W / 2 - 3, pr.y + 131, 6, 9, COL.gold);
  text(ctx, 'een spel gemaakt door Hugo en Skip', W / 2, pr.y + 170, 22, '#4a2e14', 'center', 600, false);

  // ridder met fakkels
  const kn = heroKnight;
  kn.facing = 1;
  drawTorch(ctx, W / 2 - 150, 330, t);
  drawTorch(ctx, W / 2 + 150, 330, t);
  drawKnight(ctx, kn, W / 2 - 14, 440 - 56, PX * 2);

  for (const e of embers) { e.t -= 1 / 60; e.y += e.vy / 60; e.x += e.vx / 60; pxRect(ctx, e.x, e.y, PX, PX, e.t > 0.8 ? '#ffd23a' : '#f08a24'); }
  for (let i = embers.length - 1; i >= 0; i--) if (embers[i].t <= 0) embers.splice(i, 1);

  if (t > 1.2 && Math.floor(t * 2) % 2 === 0) {
    text(ctx, touch.enabled ? 'Tik om verder te gaan' : 'Druk op een toets of klik om verder te gaan', W / 2, 506, 18, COL.parchment, 'center', 600);
  }
  ctx.globalAlpha = 1;
}

// ---------- Spelerskeuze ----------
const profileUI = { mode: 'list', error: '' };
const nameInput = document.createElement('input');
nameInput.maxLength = 12;
nameInput.placeholder = 'Jouw naam';
nameInput.autocomplete = 'off';
nameInput.spellcheck = false;
Object.assign(nameInput.style, {
  position: 'fixed', display: 'none', textAlign: 'center', background: '#ecd9a8', color: '#2a1d10',
  border: '3px solid #8a6414', outline: 'none', borderRadius: '0', zIndex: '10', padding: '0',
  fontFamily: FONT_FAMILY, fontWeight: '600', userSelect: 'text', webkitUserSelect: 'text', boxSizing: 'border-box',
});
document.body.appendChild(nameInput);
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitName(); } });

function placeInput(r) {
  const c = canvas.getBoundingClientRect(), sc = c.width / W;
  Object.assign(nameInput.style, {
    left: c.left + r.x * sc + 'px', top: c.top + r.y * sc + 'px',
    width: r.w * sc + 'px', height: r.h * sc + 'px', fontSize: Math.round(24 * sc) + 'px', display: 'block',
  });
}
function hideInput() { nameInput.style.display = 'none'; nameInput.blur(); }

function submitName() {
  const v = validateName(nameInput.value);
  if (v.error) { profileUI.error = v.error; return; }
  addProfile(v.name);
  nameInput.value = '';
  profileUI.error = '';
  hideInput();
  setState('menu');
}

function openProfiles() {
  profileUI.mode = profiles.list.length ? 'list' : 'new';
  profileUI.error = '';
  setState('profiles');
}

function drawProfiles(ctx, dt) {
  bgScene.update(dt);
  drawBackground(ctx, bgScene); drawWorld(ctx, bgScene);
  ctx.fillStyle = 'rgba(8,6,20,0.55)'; ctx.fillRect(0, 0, W, H);
  titleText(ctx, 'Wie speelt er?', W / 2, 92, 46);
  const panel = { x: W / 2 - 250, y: 120, w: 500, h: 380 };
  pixelPanel(ctx, panel.x, panel.y, panel.w, panel.h, 0.95);

  if (profileUI.mode === 'new') {
    text(ctx, 'Typ je naam:', W / 2, panel.y + 60, 20, COL.parchment, 'center', 600);
    const ir = { x: W / 2 - 160, y: panel.y + 80, w: 320, h: 48 };
    placeInput(ir);
    if (document.activeElement !== nameInput && !touch.enabled) nameInput.focus();
    if (profileUI.error) text(ctx, profileUI.error, W / 2, panel.y + 156, 16, COL.red, 'center', 600);
    text(ctx, 'Je naam wordt gebruikt om jouw spel op te slaan.', W / 2, panel.y + 190, 14, '#bbb', 'center');
    if (button(ctx, { x: W / 2 - 160, y: panel.y + 220, w: 320, h: 52 }, 'Start')) submitName();
    if (profiles.list.length && button(ctx, { x: W / 2 - 160, y: panel.y + 290, w: 320, h: 46 }, 'Terug', { size: 16 })) {
      hideInput(); profileUI.mode = 'list'; profileUI.error = '';
    }
    return;
  }

  hideInput();
  profiles.list.forEach((name, i) => {
    const r = { x: panel.x + 30, y: panel.y + 26 + i * 62, w: panel.w - 120, h: 52 };
    const s = readSave(name);
    const sub = s ? 'Dag ' + s.day + ' · Level ' + s.player.level : 'Nog geen spel';
    if (button(ctx, r, name, { sub, selected: name === currentPlayer, size: 18 })) { selectProfile(name); setState('menu'); }
    const del = { x: panel.x + panel.w - 80, y: r.y, w: 52, h: 52 };
    if (button(ctx, del, 'X', { danger: true })) {
      askConfirm('Speler "' + name + '" en zijn of haar spel verwijderen?', 'Verwijder', () => removeProfile(name));
    }
  });
  if (profiles.list.length < MAX_PROFILES) {
    const r = { x: panel.x + 30, y: panel.y + 26 + profiles.list.length * 62, w: panel.w - 60, h: 52 };
    if (button(ctx, r, '+ Nieuwe speler')) { profileUI.mode = 'new'; nameInput.value = ''; }
  }
}

// ---------- Hoofdmenu ----------
const menuUI = { sel: 0, save: null };
function openMenu() {
  if (!currentPlayer) { openProfiles(); return; }
  setState('menu'); // setState ververst ook de opslag-info voor het menu
}

function startNewGame() {
  deleteSave();
  game = new Game();
  game.save();
  setState('play');
}

function drawMenu(ctx, dt) {
  bgScene.update(dt);
  drawBackground(ctx, bgScene); drawWorld(ctx, bgScene);
  ctx.fillStyle = 'rgba(8,6,20,0.45)'; ctx.fillRect(0, 0, W, H);
  titleText(ctx, 'De Laatste Ridder', W / 2, 104, 64);

  // ridder links, groot
  heroKnight.facing = 1;
  drawKnight(ctx, heroKnight, 150, 452 - 56, PX * 3);

  const items = [];
  const s = menuUI.save;
  if (s) items.push({ label: 'Ga verder', sub: 'Dag ' + s.day + ' · Level ' + s.player.level + ' · ' + saveAgeText(s.savedAt), act: () => { game = loadGame(s); setState('play'); } });
  items.push({ label: 'Nieuw spel', act: () => {
    if (s) askConfirm('Nieuw spel beginnen? Je huidige spel (dag ' + s.day + ') wordt gewist.', 'Ja, nieuw', startNewGame);
    else startNewGame();
  } });
  items.push({ label: 'Regels', act: () => { rulesUI.tab = 0; setState('rules'); } });
  items.push({ label: 'Speler wisselen', act: openProfiles });

  if (pressed.ArrowDown || pressed.KeyS) menuUI.sel = (menuUI.sel + 1) % items.length;
  if (pressed.ArrowUp || pressed.KeyW) menuUI.sel = (menuUI.sel + items.length - 1) % items.length;
  menuUI.sel = Math.min(menuUI.sel, items.length - 1);

  const bw = 340, bh = 62, x0 = W / 2 - bw / 2 + 60, y0 = 170;
  items.forEach((it, i) => {
    const r = { x: x0, y: y0 + i * 72, w: bw, h: it.sub ? bh : 54 };
    if (!touch.enabled && inRect(mouse, r)) menuUI.sel = i;
    if (button(ctx, r, it.label, { sub: it.sub, selected: menuUI.sel === i, size: 22 })) it.act();
  });
  if (pressed.Enter && !confirmBox) items[menuUI.sel].act();

  pixelPanel(ctx, 12, H - 52, 250, 40, 0.85);
  text(ctx, 'Speler: ' + currentPlayer, 26, H - 25, 16, COL.parchment, 'left', 600);
  text(ctx, 'Een spel van Hugo en Skip', W - 14, H - 18, 14, 'rgba(255,255,255,0.8)', 'right');
}

// ---------- Regels ----------
const rulesUI = { tab: 0 };
const RULES = [
  ['Het doel', 'Overleef zo veel mogelijk dagen als ridder. Versla wezens, vind betere uitrusting en word sterker.'],
  ['Eten en drinken', 'Elke dag moet je ' + MEAT_PER_DAY + ' stukken vlees eten en ' + WATER_PER_DAY + ' glas water drinken. Bij zonsopgang wordt dat gecontroleerd. Te weinig gegeten? Dan verlies je ' + HUNGER_DMG + ' HP per stuk vlees en ' + THIRST_DMG + ' HP als je geen water had. Gehaald? Dan krijg je +20 HP.'],
  ['Waar haal je het?', 'Wolven geven 1 stuk vlees, zwijnen 2. Water haal je bij een put (elke put 1 glas per dag). Brood, appels en kaas geven HP, maar tellen niet als vlees.'],
  ['Dag en nacht', 'Een dag duurt 4 minuten. \'s Nachts komen er skeletten: sterker, maar ze kunnen uitrusting laten vallen.'],
  ['Kisten en goud', 'Kisten bevatten goud, eten, drankjes en uitrusting. Wezens laten ook goud vallen. Hoe verder naar rechts, hoe betere buit, maar ook sterkere wezens.'],
  ['De handelaar', 'Er zijn maar twee handelaars: één bij de start en één heel ver weg. Ze verkopen eten, water, drankjes en uitrusting. Putten zijn ook schaars, dus neem water mee!'],
  ['Springlaarzen', 'Met springlaarzen spring je in de lucht nog een keer (dubbele sprong). Zo haal je de hoge stenen platforms, waar kisten met betere buit staan.'],
  ['Reuzen en legendarisch', 'Heel soms verschijnt een reus: twee keer zo groot en veel sterker. Versla je hem, dan heb je kans op een legendarisch regenboog-item. Die vind je nergens anders!'],
  ['Vechten en blokkeren', 'Met je schild blokkeer je aanvallen van voren. Blok je een stormend zwijn, dan raakt het even versuft. Met XP ga je een level omhoog: meer HP en meer schade.'],
  ['Opslaan', 'Het spel slaat automatisch op. Ga je dood, dan is je spel voorbij en begin je opnieuw.'],
];
const CONTROLS = [
  ['Lopen', 'A / D of pijltjes', 'pijlen links onderin'],
  ['Springen (2x met laarzen)', 'W, pijl omhoog of Spatie', 'pijl omhoog'],
  ['Door platform zakken', 'S of pijl omlaag', 'pijl omlaag'],
  ['Aanvallen', 'J of linkermuisknop', 'zwaardknop'],
  ['Blokkeren', 'L of rechtermuisknop (vasthouden)', 'schildknop (vasthouden)'],
  ['Put, kist, handelaar', 'E', 'E-knop'],
  ['Tas (inventaris)', 'I of Tab', 'Tas onderin'],
  ['Eten / drinken / genezen', '1 / 2 / 3', 'vakjes onderin'],
  ['Opslaan', 'K', 'Opslaan rechtsboven'],
  ['Menu (slaat ook op)', 'Esc of MENU-knop', 'MENU rechtsboven'],
];

function drawRules(ctx, dt) {
  bgScene.update(dt);
  drawBackground(ctx, bgScene); drawWorld(ctx, bgScene);
  ctx.fillStyle = 'rgba(8,6,20,0.55)'; ctx.fillRect(0, 0, W, H);
  const pr = { x: 50, y: 70, w: W - 100, h: H - 90 };
  if (button(ctx, { x: 50, y: 14, w: 140, h: 44 }, '← Terug', { size: 18 }) || pressed.Escape) { openMenu(); return; }
  ['Spelregels', 'Besturing'].forEach((l, i) => {
    if (button(ctx, { x: W / 2 - 200 + i * 210, y: 14, w: 190, h: 44 }, l, { selected: rulesUI.tab === i, size: 18 })) rulesUI.tab = i;
  });
  if (pressed.ArrowRight || pressed.ArrowLeft) rulesUI.tab = 1 - rulesUI.tab;
  parchment(ctx, pr.x, pr.y, pr.w, pr.h);

  if (rulesUI.tab === 0) {
    // drie kolommen; een blok dat niet meer past gaat naar de volgende kolom
    const cols = 3, gap = 24, colW = (pr.w - 48 - gap * (cols - 1)) / cols;
    let col = 0, y = pr.y + 34;
    RULES.forEach(([title, body]) => {
      ctx.font = font(14);
      const lines = wrapText(ctx, body, colW);
      const need = 21 + lines.length * 17 + 12;
      if (y + need > pr.y + pr.h - 8 && col < cols - 1) { col++; y = pr.y + 34; }
      const x = pr.x + 24 + col * (colW + gap);
      text(ctx, title, x, y, 17, '#7a3b10', 'left', 700, false);
      lines.forEach((l, i) => text(ctx, l, x, y + 20 + i * 17, 14, COL.ink, 'left', 500, false));
      y += need;
    });
  } else {
    const x0 = pr.x + 30, x1 = pr.x + 300, x2 = pr.x + 590;
    text(ctx, 'Wat', x0, pr.y + 40, 19, '#7a3b10', 'left', 700, false);
    text(ctx, 'Computer', x1, pr.y + 40, 19, '#7a3b10', 'left', 700, false);
    text(ctx, 'Telefoon', x2, pr.y + 40, 19, '#7a3b10', 'left', 700, false);
    pxRect(ctx, x0, pr.y + 50, pr.w - 60, PX, '#8a6414');
    CONTROLS.forEach(([a, b, c], i) => {
      const y = pr.y + 80 + i * 34;
      text(ctx, a, x0, y, 16, COL.ink, 'left', 600, false);
      text(ctx, b, x1, y, 16, COL.ink, 'left', 500, false);
      text(ctx, c, x2, y, 16, COL.ink, 'left', 500, false);
    });
    text(ctx, 'Op een telefoon: houd hem liggend. Rechtop staan pauzeert het spel.', pr.x + pr.w / 2, pr.y + pr.h - 22, 15, '#5a3a1e', 'center', 600, false);
  }
}
