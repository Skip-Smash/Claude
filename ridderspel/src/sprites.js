// ===== Pixel-art: sprites, paletten en tekenen van wereld en figuren =====
// Sprites zijn tekstroosters: elk teken is één pixel, '.' is doorzichtig, 'k' is de donkere omlijning.
// Een palet zegt welke kleur bij welk teken hoort. Zo kun je met één rooster meerdere kleurvarianten maken
// (bijv. hetzelfde harnas in leer, maliën of plaat).

const OUTLINE = '#14141c';
const bakeCache = new WeakMap();

function palKey(p) { let s = ''; for (const k in p) s += k + p[k]; return s; }

// Zet een rooster + palet één keer om naar een klein plaatje (1 pixel per teken) en onthoud het
function bake(grid, pal) {
  let m = bakeCache.get(grid);
  if (!m) bakeCache.set(grid, m = new Map());
  const pk = palKey(pal);
  let c = m.get(pk);
  if (c) return c;
  const w = Math.max(...grid.map(r => r.length)), h = grid.length;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  for (let r = 0; r < h; r++) {
    for (let q = 0; q < grid[r].length; q++) {
      const ch = grid[r][q];
      if (ch === '.') continue;
      const col = pal[ch] !== undefined ? pal[ch] : (ch === 'k' ? OUTLINE : null);
      if (!col) continue;
      x.fillStyle = col; x.fillRect(q, r, 1, 1);
    }
  }
  m.set(pk, c);
  return c;
}

function drawSprite(ctx, grid, pal, x, y, scale = PX, flip = false) {
  const c = bake(grid, pal);
  drawBaked(ctx, c, x, y, scale, flip);
}

function drawBaked(ctx, c, x, y, scale = PX, flip = false) {
  ctx.imageSmoothingEnabled = false;
  x = Math.round(x); y = Math.round(y);
  if (flip) {
    ctx.save();
    ctx.translate(x + c.width * scale, y);
    ctx.scale(-1, 1);
    ctx.drawImage(c, 0, 0, c.width * scale, c.height * scale);
    ctx.restore();
  } else {
    ctx.drawImage(c, x, y, c.width * scale, c.height * scale);
  }
}

function pxRect(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const a = c1.match(/\w\w/g).map(h => parseInt(h, 16));
  const b = c2.match(/\w\w/g).map(h => parseInt(h, 16));
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}

// Maakt automatisch pixel-art van een vorm: omlijning, lichte kant linksboven, schaduw rechtsonder
function maskSprite(w, h, inside, cols) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const m = (i, j) => i >= 0 && j >= 0 && i < w && j < h && inside(i, j);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (!m(i, j)) continue;
      let col = cols.m;
      if (!m(i - 1, j) || !m(i + 1, j) || !m(i, j - 1) || !m(i, j + 1)) col = cols.o;
      else if (!m(i - 1, j - 2) || !m(i - 2, j - 1)) col = cols.l;
      else if (!m(i + 1, j + 2) || !m(i + 2, j + 1)) col = cols.d;
      else if (cols.n && (i * 7 + j * 13) % 19 === 0) col = cols.n;
      x.fillStyle = col; x.fillRect(i, j, 1, 1);
    }
  }
  return c;
}

const circlesMask = blobs => (i, j) => blobs.some(([cx, cy, r]) => (i - cx) ** 2 + (j - cy) ** 2 <= r * r + r * 0.6);

// ================= RIDDER =================

const KNIGHT_W = 16;
const KNIGHT_BODY = [
  '......kkkkk.....',
  '.....kMMMMMk....',
  '.....kMmggggk...',
  '.....kMmvvgvk...',
  '.....kMmmmgmk...',
  '.....knmmmgmk...',
  '......knnnnk....',
  '....kkgAAAAgkk..',
  '...kAAkgAAgkAAk.',
  '...kAakcAAckaAk.',
  '...kdakccccckdk.',
  '....kkkbbgbbkk..',
  '.....kcccccck...',
  '.....kcCccCck...',
];
const KNIGHT_LEGS_STAND = [
  '......kak.kak...',
  '......kak.kak...',
  '......kak.kak...',
  '......kBBkkBBk..',
  '......kkkkkkkk..',
];
const KNIGHT_LEGS_WALK = [
  '.....kak...kak..',
  '....kak.....kak.',
  '....kak.....kak.',
  '...kBBk.....kBBk',
  '...kkkk.....kkkk',
];
const SHIELD_SMALL = [
  'kkkkkkk',
  'ksssssk',
  'ksSxSsk',
  'ksxxxsk',
  'ksSxSsk',
  'ksSxSsk',
  '.ksSsk.',
  '..ksk..',
  '...k...',
];

const KNIGHT_BASE = { v: '#0d0d12', b: '#4a3020', B: '#2a2a32' };
const ARMOR_PAL = {
  none:         { A: '#b39b72', a: '#8c7652', d: '#5e4d33', c: '#7a3b2a', C: '#4f2419', g: '#7a5a3a', M: '#a7adb3', m: '#737a81', n: '#4a5056' },
  harnas_leer:  { A: '#a86c3a', a: '#7f4f28', d: '#57351a', c: '#3e5a3a', C: '#2b3f28', g: '#c08a3e', M: '#a7adb3', m: '#737a81', n: '#4a5056' },
  harnas_malie: { A: '#b1bac1', a: '#7f8991', d: '#56606a', c: '#2f4a5a', C: '#203440', g: '#c9a227', M: '#b1bac1', m: '#7f8991', n: '#56606a' },
  harnas_plaat: { A: '#e3e8ec', a: '#a9b3bc', d: '#6b7782', c: '#2f4a4a', C: '#1f3333', g: '#e8bd3a', M: '#e3e8ec', m: '#a9b3bc', n: '#6b7782' },
};
const SHIELD_PAL = {
  schild_hout:   { S: '#9a6a3a', s: '#5e3c1e', x: '#5e3c1e' },
  schild_ijzer:  { S: '#7d868e', s: '#c9d0d6', x: '#c9d0d6' },
  schild_ridder: { S: '#2f4a4a', s: '#e8bd3a', x: '#e8bd3a' },
};

function knightPalette(armor, boots) {
  let pal;
  if (armor && ITEMS[armor].rainbow) {
    const st = rainbowStep();
    const A = hueHex(st * 30, 85, 66), a = hueHex(st * 30, 80, 48), d = hueHex(st * 30, 75, 32);
    const c = hueHex(((st + 6) % 12) * 30, 80, 45), C = hueHex(((st + 6) % 12) * 30, 75, 30);
    pal = Object.assign({}, KNIGHT_BASE, { A, a, d, c, C, g: '#ffffff', M: A, m: a, n: d });
  } else pal = Object.assign({}, KNIGHT_BASE, ARMOR_PAL[armor || 'none']);
  if (boots) pal.B = ITEMS[boots].rainbow ? rainbowAt(3) : ITEMS[boots].color;
  return pal;
}
function shieldPalette(id) {
  if (!id) return null;
  if (ITEMS[id].rainbow) return { S: rainbowAt(0), s: '#e8bd3a', x: '#ffffff' };
  return SHIELD_PAL[id];
}

// Zwaard als pixel-lijn, zodat het in elke hoek nog als pixel-art oogt
function swordPixels(hx, hy, ang, len, wpn) {
  const out = [];
  const sx = Math.sin(ang), sy = -Math.cos(ang);
  const perpX = Math.round(Math.cos(ang)), perpY = Math.round(Math.sin(ang));
  for (let i = -2; i <= len; i++) {
    const x = Math.round(hx + sx * i), y = Math.round(hy + sy * i);
    if (i === -2) out.push([x, y, '#e8bd3a']);
    else if (i <= 0) out.push([x, y, '#5a3a1e']);
    else if (i === 1) {
      for (let k = -2; k <= 2; k++) out.push([Math.round(hx + sx + Math.cos(ang) * k), Math.round(hy + sy + Math.sin(ang) * k), '#c9a227']);
    } else {
      if (wpn.rainbow) {
        const h = ((rainbowStep() + i) % 12) * 30;
        out.push([x, y, hueHex(h, 95, 65)]);
        if (i < len) out.push([x + perpX, y + perpY, hueHex(h, 90, 45)]);
      } else {
        out.push([x, y, i === len ? wpn.dark : wpn.color]);
        if (i < len) out.push([x + perpX, y + perpY, wpn.dark]);
      }
    }
  }
  return out;
}

// p: speler (of iets met dezelfde velden). sx, sy = linksboven van de hitbox op het scherm.
function drawKnight(ctx, p, sx, sy, s = PX) {
  const ox = Math.round(sx + p.w / 2 - KNIGHT_W * s / 2);
  const oy = Math.round(sy + p.h - 19 * s);
  const flip = p.facing < 0;
  const pal = knightPalette(p.armor, p.boots);
  const X = gx => flip ? ox + (KNIGHT_W - 1 - gx) * s : ox + gx * s;
  const place = (grid, gp, gx, gy) => {
    const gw = Math.max(...grid.map(r => r.length));
    drawSprite(ctx, grid, gp, flip ? ox + (KNIGHT_W - gx - gw) * s : ox + gx * s, oy + gy * s, s, flip);
  };

  ctx.save();
  if (p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0) ctx.globalAlpha = 0.45;

  const shieldPal = shieldPalette(p.shield);
  if (shieldPal && !p.blocking) place(SHIELD_SMALL, shieldPal, 1, 7);

  const walking = p.onGround && Math.abs(p.vx) > 10;
  const legs = walking && Math.floor(p.walkAnim / Math.PI) % 2 === 0 ? KNIGHT_LEGS_WALK : KNIGHT_LEGS_STAND;
  const bob = walking && legs === KNIGHT_LEGS_WALK ? 1 : 0;
  place(legs, pal, 0, 14);
  place(KNIGHT_BODY, pal, 0, bob);

  // Zwaard
  const wpn = ITEMS[p.weapon];
  let ang = 0.3, hx = 13, hy = 10 + bob;
  if (p.attackT > 0) {
    const prog = 1 - p.attackT / 0.25;
    ang = -1.1 + prog * 3.4;
    hx = 12; hy = 9;
  } else if (p.blocking) {
    ang = -0.15; hx = 9; hy = 9;
  }
  const len = 9 + Math.min(4, wpn.tier);
  if (wpn.tier >= 3) {
    ctx.globalAlpha *= 0.35;
    for (const [x, y] of swordPixels(hx, hy, ang, len, wpn)) pxRect(ctx, X(x) - s, oy + y * s - s, s * 3, s * 3, wpn.rainbow ? rainbowAt(x) : '#7fd4ff');
    ctx.globalAlpha /= 0.35;
  }
  for (const [x, y, col] of swordPixels(hx, hy, ang, len, wpn)) pxRect(ctx, X(x), oy + y * s, s, s, col);

  // Zwaai-boog tijdens een aanval
  if (p.attackT > 0) {
    const prog = 1 - p.attackT / 0.25;
    ctx.globalAlpha = 0.5 * (1 - prog);
    for (let a = -1.1; a < ang; a += 0.18) {
      const x = Math.round(hx + Math.sin(a) * (len + 1)), y = Math.round(hy - Math.cos(a) * (len + 1));
      pxRect(ctx, X(x), oy + y * s, s, s, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  if (shieldPal && p.blocking) place(SHIELD_SMALL, shieldPal, 10, 6);
  ctx.restore();
}

// ================= WEZENS =================

const WOLF_BODY = [
  '..............k.k...',
  '.............kGkGk..',
  'kk..........kGGGGGk.',
  'kGk.kkkkkkkkGGGGeGk.',
  '.kGkGGGGGGGGGGGGGGGk',
  '..kGGGGGGGGGGGGGGGnk',
  '..kDGGGGGGGGGGGLLkk.',
  '...kDDLLLLLLDDDDk...',
];
const WOLF_LEGS = [
  ['....kDk.kDk.kDk.kDk.', '....kk..kk..kk..kk..'],
  ['...kDk...kDkkDk...kD', '...kk....kk.kk....kk'],
];
const WOLF_PAL = { G: '#d3d8de', D: '#8a9099', L: '#f4f6f8', e: '#ffd23a', n: '#1a1a1a' };
const WOLF_PAL_ANGRY = Object.assign({}, WOLF_PAL, { e: '#ff3b2f' });

const BOAR_BODY = [
  '...........kk.......',
  '..k.kkkkkkkBBkk.....',
  '.kBkBBBBBBBBBBBk....',
  'kBkBBBBBBBBBBBBBkk..',
  '.kBBBBBBBBBBBBBeBBk.',
  '.kBBBBBBBBBBBBBBBPPk',
  '.kDBBBBBBBBBBBBBkPPk',
  '..kDDBBBBBBBBDDkTkk.',
  '...kDDDDDDDDDDk.k...',
];
const BOAR_LEGS = [
  ['...kDk.kDk..kDk.kDk.', '...kk..kk...kk..kk..'],
  ['..kDk...kDkkDk...kDk', '..kk....kk.kk....kk.'],
];
const BOAR_PAL = { B: '#9a6440', D: '#5e3b24', P: '#d9967c', T: '#f6f0dc', e: '#1a1a1a' };
const BOAR_PAL_ANGRY = Object.assign({}, BOAR_PAL, { e: '#ff3b2f' });

const SKELETON = [
  '...kkkkk........',
  '..kBBBBBk.......',
  '..kBBBBBBk......',
  '..kBkBBkBk......',
  '..kBBBBBBk......',
  '...kBkBkk.......',
  '....kBk.....k...',
  '..kkBBBkk..kRk..',
  '.kBkBkBkBkkRk...',
  '.kBkkBkkBkRk....',
  '..kkBkBkkkHk....',
  '...kkBkk.kk.....',
  '...kBBBk........',
  '...kBkBk........',
  '...kBkBk........',
  '..kBk.kBk.......',
  '..kBk.kBk.......',
  '.kkk..kkk.......',
];
const SKELETON_LEGS2 = [
  '...kBkBk........',
  '..kBk..kBk......',
  '.kBk....kBk.....',
  '.kBk....kBk.....',
  'kkk......kkk....',
];
const SKELETON_PAL = { B: '#ece8d8', R: '#9a6a4a', H: '#5a3a1e' };

const HURT = { G: '#fff', D: '#fff', L: '#fff', B: '#fff', P: '#fff', T: '#fff', R: '#fff', H: '#fff', e: '#fff', n: '#fff' };

function drawCreature(ctx, c, sx, sy) {
  const flip = c.facing < 0;
  const hurt = c.hurt > 0;
  const frame = Math.floor(c.anim / 2.2) % 2;
  let grid, pal;
  if (c.type === 'wolf') {
    grid = WOLF_BODY.concat(WOLF_LEGS[frame]);
    pal = hurt ? HURT : c.state === 'patrol' ? WOLF_PAL : WOLF_PAL_ANGRY;
  } else if (c.type === 'zwijn') {
    grid = BOAR_BODY.concat(BOAR_LEGS[frame]);
    pal = hurt ? HURT : (c.state === 'charge' || c.state === 'chase') ? BOAR_PAL_ANGRY : BOAR_PAL;
  } else {
    grid = frame === 0 ? SKELETON : SKELETON.slice(0, 13).concat(SKELETON_LEGS2);
    pal = hurt ? HURT : SKELETON_PAL;
  }
  // Roosters cachen per combinatie: we bewaren ze, zodat bake() ze herkent
  grid = cachedGrid(c.type + frame, grid);
  const c2 = bake(grid, pal);
  const sc = c.giant ? PX * 2 : PX;
  const x = sx + c.w / 2 - c2.width * sc / 2;
  const y = sy + c.h - c2.height * sc;
  if (c.stun > 0) {
    ctx.fillStyle = '#ffd23a';
    for (let i = 0; i < 3; i++) {
      const a = performance.now() / 200 + i * 2.1;
      pxRect(ctx, sx + c.w / 2 + Math.cos(a) * 12, y - 8 + Math.sin(a) * 4, PX, PX, '#ffd23a');
    }
  }
  drawBaked(ctx, c2, x, y, sc, flip);

  if (c.giant) {
    const bw = c.w;
    text(ctx, 'REUZEN' + c.def.name.toUpperCase(), sx + c.w / 2, y - 22, 15, '#ff6a5a', 'center', 700);
    pxRect(ctx, sx - 3, y - 15, bw + 6, 12, OUTLINE);
    pxRect(ctx, sx, y - 12, bw * (c.hp / c.maxHp), 6, '#e74c3c');
  } else if (c.hp < c.maxHp) {
    const bw = Math.max(30, c.w);
    pxRect(ctx, sx + c.w / 2 - bw / 2 - 3, y - 12, bw + 6, 9, OUTLINE);
    pxRect(ctx, sx + c.w / 2 - bw / 2, y - 9, bw * (c.hp / c.maxHp), 3, '#e74c3c');
  }
}

const gridCache = new Map();
function cachedGrid(key, grid) {
  if (!gridCache.has(key)) gridCache.set(key, grid);
  return gridCache.get(key);
}

// ================= WERELD-OBJECTEN =================

const WELL = [
  '....kkkkkkkkkkkk....',
  '...kRRRRRRRRRRRRk...',
  '..kRRrRRRRRRRrRRRk..',
  '.kRRRRRRRRRRRRRRRRk.',
  'kkkkkkkkkkkkkkkkkkkk',
  '...kPk........kPk...',
  '...kPk...kk...kPk...',
  '...kPk...kk...kPk...',
  '...kPk..kbbk..kPk...',
  '...kPk..kbbk..kPk...',
  '...kPk...kk...kPk...',
  '...kPk........kPk...',
  '.kkkkkkkkkkkkkkkkkk.',
  '.kSSSSSSSSSSSSSSSSk.',
  '.kwwwwwwwwwwwwwwwwk.',
  '.kSsSSSsSSSSsSSSsSk.',
  '.kSSSSsSSSsSSSSsSSk.',
  '.ksSSSSSSsSSSSSSSsk.',
  '.kSSsSSSSSSSsSSSSSk.',
  '.kSSSSSsSSSSSSsSSSk.',
  '.kkkkkkkkkkkkkkkkkk.',
];
const WELL_PAL_FULL = { R: '#9a3a2a', r: '#c2553c', P: '#7a5530', b: '#8a6a40', S: '#a3a7ae', s: '#70747c', w: '#3a8fd6' };
const WELL_PAL_EMPTY = Object.assign({}, WELL_PAL_FULL, { w: '#22262c' });

const CHEST_CLOSED = [
  '.kkkkkkkkkkkk.',
  'kWWWWWWWWWWWWk',
  'kWwwwwwwwwwwWk',
  'kBBBBBBBBBBBBk',
  'kWWWWkggkWWWWk',
  'kWBWWkgYkWWBWk',
  'kWBWWWkkWWWBWk',
  'kWBWWWWWWWWBWk',
  'kwBwwwwwwwwBwk',
  'kkkkkkkkkkkkkk',
];
const CHEST_OPEN = [
  '.kkkkkkkkkkkk.',
  'kWWWWWWWWWWWWk',
  'kBBBBBBBBBBBBk',
  'kkkkkkkkkkkkkk',
  'kIIIIIIIIIIIIk',
  'kWBWWWWWWWWBWk',
  'kWBWWWWWWWWBWk',
  'kWBWWWWWWWWBWk',
  'kwBwwwwwwwwBwk',
  'kkkkkkkkkkkkkk',
];
const CHEST_BAND = { 1: '#b07a3c', 2: '#c8ced4', 3: '#e8bd3a' };
const chestPal = tier => ({ W: '#8a5a30', w: '#5e3c1e', B: CHEST_BAND[tier], g: '#e8bd3a', Y: '#1a1a1a', I: '#1e140b' });

const MERCHANT = [
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'kRRWWRRWWRRWWRRWWRRWWRRWWRRWWk',
  'kRRWWRRWWRRWWRRWWRRWWRRWWRRWWk',
  '.kRWkRWkRWkRWkRWkRWkRWkRWkRWk.',
  '..k..k..k..k..k..k..k..k..k...',
  '..kPk...................kPk...',
  '..kPk.......kkkkk.......kPk...',
  '..kPk......kHHHHHk......kPk...',
  '..kPk.....kHHHHHHHk.....kPk...',
  '..kPk.....kHhFFFFHk.....kPk...',
  '..kPk.....kHFeFeFHk.....kPk...',
  '..kPk.....kHFFFFFHk.....kPk...',
  '..kPk......kHFFFHk......kPk...',
  '..kPk.....kHHHHHHHk.....kPk...',
  '..kPk..YY.kHHHgHHHk.ab..kPk...',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'kTTTTTTTTTTTTTTTTTTTTTTTTTTTTk',
  'kTtTTTTTTTTTTTTTTTTTTTTTTTtTTk',
  'kTTTTTTTTTTTTTTTTTTTTTTTTTTTTk',
  'kTTTTTTTTTTTTTTTTTTTTTTTTTTTTk',
  'kTtTTTTTTTTTTTTTTTTTTTTTTTtTTk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
];
const MERCHANT_PAL = { R: '#b83a2e', W: '#f2ead7', P: '#7a5530', H: '#5a3a6a', h: '#3e2850', F: '#e8b88e', e: '#1a1a1a', g: '#e8bd3a', T: '#8a5a30', t: '#5e3c1e', Y: '#e8bd3a', a: '#d0342c', b: '#3a8fd6' };

// ================= GEGENEREERDE PLAATJES (bomen, struiken, wolken...) =================

const TREE_COLS = [
  { o: '#1d3a1f', l: '#6fb24e', m: '#3f8a3a', d: '#2a5e2a', n: '#2a5e2a' },
  { o: '#1d3a1f', l: '#8cc45a', m: '#5a9a3c', d: '#3b6e2c', n: '#3b6e2c' },
  { o: '#152e22', l: '#4fa070', m: '#2f7a4f', d: '#1f5638', n: '#1f5638' },
];
const treeSprites = [];
function getTree(v) {
  if (treeSprites[v]) return treeSprites[v];
  const r = mulberry32(v * 977 + 13);
  const w = 28, h = 36;
  const blobs = [[14, 9, 7 + r() * 2], [7, 15, 5 + r() * 2], [21, 15, 5 + r() * 2], [14, 17, 6 + r() * 2]];
  const canopy = maskSprite(w, h, (i, j) => j < 26 && circlesMask(blobs)(i, j), TREE_COLS[v % 3]);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = OUTLINE; x.fillRect(11, 16, 6, h - 16); x.fillRect(9, h - 2, 10, 2);
  x.fillStyle = '#6b4428'; x.fillRect(12, 16, 4, h - 17); x.fillRect(10, h - 2, 8, 1);
  x.fillStyle = '#8a5a34'; x.fillRect(12, 16, 1, h - 17);
  x.drawImage(canopy, 0, 0);
  return treeSprites[v] = c;
}

let bushSprite, rockSprite, cloudSprites = [], sunSprite, moonSprite, coinSprite;
function getBush() {
  return bushSprite || (bushSprite = maskSprite(16, 9, circlesMask([[4, 6, 3.5], [9, 4, 4.5], [13, 6, 3]]),
    { o: '#1d3a1f', l: '#7cc45a', m: '#4c9a3f', d: '#357a2f', n: '#357a2f' }));
}
function getRock() {
  return rockSprite || (rockSprite = maskSprite(12, 7, (i, j) => ((i - 6) / 6) ** 2 + ((j - 7) / 6.5) ** 2 <= 1,
    { o: '#2a2d33', l: '#b8bcc4', m: '#8a8f96', d: '#62666d' }));
}
function getCloud(v) {
  if (cloudSprites[v]) return cloudSprites[v];
  const r = mulberry32(v * 31 + 7);
  const blobs = [[8, 8, 5], [15, 6, 6 + r() * 2], [23, 8, 5], [30 * 0.6 + r() * 4, 9, 4]];
  return cloudSprites[v] = maskSprite(34, 14, (i, j) => j < 13 && circlesMask(blobs)(i, j),
    { o: '#c9d6e3', l: '#ffffff', m: '#f1f6fa', d: '#d6e2ec' });
}
function getSun() {
  return sunSprite || (sunSprite = maskSprite(17, 17, circlesMask([[8, 8, 7.4]]),
    { o: '#f0a830', l: '#fff6b0', m: '#ffe46b', d: '#f7c948' }));
}
function getMoon() {
  if (moonSprite) return moonSprite;
  moonSprite = maskSprite(15, 15, circlesMask([[7, 7, 6.4]]), { o: '#9aa3b8', l: '#ffffff', m: '#e6eaf2', d: '#c3cad8' });
  const x = moonSprite.getContext('2d');
  x.fillStyle = '#c3cad8'; x.fillRect(4, 5, 2, 2); x.fillRect(8, 9, 3, 2); x.fillRect(9, 4, 1, 1);
  return moonSprite;
}

// Grondtegel: gras + aarde met steentjes (één keer getekend, daarna herhaald)
let groundTile = null;
function getGroundTile() {
  if (groundTile) return groundTile;
  const w = 64, h = 84;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const r = mulberry32(4242);
  x.fillStyle = '#6b4a2f'; x.fillRect(0, 5, w, h - 5);
  for (let i = 0; i < w; i++) {
    // grassprietjes boven de rand
    if (r() < 0.55) { x.fillStyle = '#4c9a3f'; x.fillRect(i, 1, 1, 1); }
    if (r() < 0.18) { x.fillStyle = '#7cc45a'; x.fillRect(i, 0, 1, 1); }
    x.fillStyle = '#4c9a3f'; x.fillRect(i, 2, 1, 3);
    if (r() < 0.4) { x.fillStyle = '#7cc45a'; x.fillRect(i, 2, 1, 1); }
    x.fillStyle = r() < 0.5 ? '#357a2f' : '#2c6428'; x.fillRect(i, 5, 1, r() < 0.4 ? 2 : 1);
    for (let j = 7; j < h; j++) {
      const q = r();
      if (q < 0.06) { x.fillStyle = '#553a24'; x.fillRect(i, j, 1, 1); }
      else if (q < 0.09) { x.fillStyle = '#86603e'; x.fillRect(i, j, 1, 1); }
    }
  }
  for (let s = 0; s < 16; s++) {
    const sx = Math.floor(r() * (w - 3)), sy = 9 + Math.floor(r() * (h - 12));
    x.fillStyle = '#3b2a1c'; x.fillRect(sx, sy, 3, 2);
    x.fillStyle = '#8a8f96'; x.fillRect(sx, sy, 2, 1);
  }
  return groundTile = c;
}

// ================= ACHTERGROND =================

function skyColors(dark, dusk) {
  let top = mixColor('#6fb6e6', '#0a1030', dark);
  let bottom = mixColor('#cfe8f5', '#1c2448', dark);
  return [top, bottom, dusk];
}

// g: object met time, camX, isNight en darkness()
function drawBackground(ctx, g) {
  const dark = g.darkness();
  const dusk = Math.max(0, 1 - Math.abs(g.time - 0.68) / 0.06);
  // Sterrenhemel in banden (retro-look)
  const bands = 12;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const day = mixColor('#5aa8e0', '#d4ecf7', t).match(/\d+/g).map(Number);
    const night = mixColor('#070b22', '#232c56', t).match(/\d+/g).map(Number);
    const col = day.map((v, k) => Math.round(lerp(v, night[k], dark)));
    ctx.fillStyle = 'rgb(' + col.join(',') + ')';
    ctx.fillRect(0, Math.floor(i * GROUND_Y / bands), W, Math.ceil(GROUND_Y / bands) + 1);
  }
  if (dusk > 0) { ctx.fillStyle = 'rgba(240,130,80,' + (dusk * 0.35) + ')'; ctx.fillRect(0, 0, W, GROUND_Y); }

  if (dark > 0) {
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5) % W, sy = (i * 71.3) % 300;
      const tw = (Math.sin(performance.now() / 500 + i) + 1) / 2;
      ctx.fillStyle = 'rgba(255,255,255,' + (dark * (0.4 + tw * 0.6)) + ')';
      ctx.fillRect(Math.round(sx / PX) * PX, Math.round(sy / PX) * PX, PX, PX);
    }
  }

  const t = g.time;
  if (!g.isNight) {
    const a = t / NIGHT_START;
    drawBaked(ctx, getSun(), 80 + a * (W - 200), 250 - Math.sin(a * Math.PI) * 200, PX);
  } else {
    const a = (t - NIGHT_START) / (1 - NIGHT_START);
    drawBaked(ctx, getMoon(), 80 + a * (W - 200), 250 - Math.sin(a * Math.PI) * 200, PX);
  }

  // Wolken
  ctx.globalAlpha = 1 - dark * 0.7;
  for (let i = 0; i < 5; i++) {
    const wx = ((i * 420 - g.camX * 0.08 + performance.now() / 300) % (W + 300) + W + 300) % (W + 300) - 150;
    drawBaked(ctx, getCloud(i % 3), wx, 40 + (i * 53) % 110, PX);
  }
  ctx.globalAlpha = 1;

  // Bergen en heuvels in blokjes
  const layers = [
    { f: 0.15, base: 330, amp: 70, col: ['#7d97b0', '#151c38'], snow: ['#e8eef4', '#3a4466'], freq: 0.004 },
    { f: 0.4,  base: 392, amp: 38, col: ['#5d8f55', '#101a26'], freq: 0.008 },
  ];
  for (const L of layers) {
    const col = mixColor(L.col[0], L.col[1], dark);
    const snow = L.snow ? mixColor(L.snow[0], L.snow[1], dark) : null;
    for (let x = 0; x < W; x += PX * 2) {
      const wx = x + g.camX * L.f;
      let y = L.base - Math.sin(wx * L.freq) * L.amp - Math.sin(wx * L.freq * 2.7 + 1) * L.amp * 0.4;
      y = Math.round(y / PX) * PX;
      ctx.fillStyle = col; ctx.fillRect(x, y, PX * 2, H - y);
      if (snow && y < L.base - L.amp * 0.75) { ctx.fillStyle = snow; ctx.fillRect(x, y, PX * 2, PX * 2); }
    }
  }
}

// Grond tekenen: elk stuk grond op zijn eigen hoogte, met een donkere rand bij elke trede
function drawTerrain(ctx, w, cam) {
  const tile = getGroundTile(), tw = tile.width * PX;
  const segs = w.ground;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.x1 < cam - 10 || s.x0 > cam + W + 10) continue;
    const x0 = s.x0 - cam, x1 = s.x1 - cam;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, H); ctx.clip();
    for (let x = -(cam % tw); x < W; x += tw) {
      if (x + tw < x0 || x > x1) continue;
      drawBaked(ctx, tile, x, s.y - 2 * PX, PX);
    }
    ctx.restore();
    // zijkant van een trede: donkere rand en schaduw aan de hoge kant
    const next = segs[i + 1];
    if (next && next.y !== s.y) {
      const hiLeft = s.y < next.y, top = Math.min(s.y, next.y), bot = Math.max(s.y, next.y);
      const ex = x1;
      if (hiLeft) {
        pxRect(ctx, ex - PX, top, PX, bot - top + 2 * PX, OUTLINE);
        pxRect(ctx, ex - 2 * PX, top + 3 * PX, PX, bot - top - PX, '#553a24');
      } else {
        pxRect(ctx, ex, top, PX, bot - top + 2 * PX, OUTLINE);
        pxRect(ctx, ex + PX, top + 3 * PX, PX, bot - top - PX, '#553a24');
      }
    }
  }
}

function drawPlatform(ctx, x, y, w, high) {
  const h = 5 * PX;
  pxRect(ctx, x, y, w, h, OUTLINE);
  pxRect(ctx, x + PX, y + PX, w - 2 * PX, h - 2 * PX, high ? '#7d858c' : '#8a5a30');
  pxRect(ctx, x + PX, y + PX, w - 2 * PX, PX, high ? '#c9d0d6' : '#b07a44');
  pxRect(ctx, x + PX, y + h - 2 * PX, w - 2 * PX, PX, '#5e3c1e');
  for (let i = 10 * PX; i < w - 3 * PX; i += 10 * PX) {
    pxRect(ctx, x + i, y + PX, PX, h - 2 * PX, '#5e3c1e');
    pxRect(ctx, x + i - PX, y + 2 * PX, PX, PX, '#cfc6b0');
  }
  // steunbalkjes
  pxRect(ctx, x + 2 * PX, y + h, PX * 2, PX * 2, OUTLINE);
  pxRect(ctx, x + w - 4 * PX, y + h, PX * 2, PX * 2, OUTLINE);
}

function drawWorld(ctx, g) {
  const cam = Math.round(g.camX / PX) * PX;
  const w = g.world;
  const vis = (x, ww) => x + ww > cam - 60 && x < cam + W + 60;

  for (const t of w.trees) {
    if (!vis(t.x - 45, 90)) continue;
    drawBaked(ctx, getTree(t.v), t.x - cam - 14 * PX, t.y - 36 * PX + PX, PX);
  }
  for (const b of w.bushes) {
    if (!vis(b.x, 50)) continue;
    drawBaked(ctx, getBush(), b.x - cam, b.y - 8 * PX, PX);
  }

  drawTerrain(ctx, w, cam);
  for (const r of w.rocks) {
    if (!vis(r.x, 40)) continue;
    drawBaked(ctx, getRock(), r.x - cam, r.y - 4 * PX, PX);
  }

  for (const p of w.platforms) if (vis(p.x, p.w)) drawPlatform(ctx, p.x - cam, p.y, p.w, p.high);
  for (const m of w.merchants) {
    if (!vis(m.x, m.w)) continue;
    drawSprite(ctx, MERCHANT, MERCHANT_PAL, m.x - cam, m.y, PX);
    ctx.font = font(13, 700); ctx.textAlign = 'center';
    ctx.fillStyle = OUTLINE; ctx.fillText('HANDELAAR', m.x - cam + m.w / 2 + 1, m.y - 5);
    ctx.fillStyle = COL.gold; ctx.fillText('HANDELAAR', m.x - cam + m.w / 2, m.y - 6);
    ctx.textAlign = 'left';
  }
  for (const well of w.wells) {
    if (!vis(well.x, well.w)) continue;
    drawSprite(ctx, WELL, well.lastDay < g.day ? WELL_PAL_FULL : WELL_PAL_EMPTY, well.x - cam, well.y, PX);
  }
  for (const c of w.chests) {
    if (!vis(c.x, c.w)) continue;
    drawSprite(ctx, c.open ? CHEST_OPEN : CHEST_CLOSED, chestPal(c.tier), c.x - cam, c.y, PX);
  }
}

function drawNightOverlay(ctx, g) {
  const dark = g.darkness();
  if (dark <= 0) return;
  const p = g.player;
  const px = p.x - g.camX + p.w / 2, py = p.y + p.h / 2;
  const grad = ctx.createRadialGradient(px, py, 40, px, py, 300);
  grad.addColorStop(0, 'rgba(5,8,25,' + (dark * 0.1) + ')');
  grad.addColorStop(1, 'rgba(5,8,25,' + (dark * 0.66) + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

// ================= TEKST & PANELEN IN PIXEL-STIJL =================

function text(ctx, str, x, y, size, color = COL.white, align = 'left', weight = 500, shadow = true) {
  if (color === 'rainbow') color = rainbowAt(x / 60);
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillText(str, x + 2, y + 2); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

// Grote titeltekst met dikke donkere rand
function titleText(ctx, str, x, y, size, fill = COL.gold, edge = '#2a1606') {
  ctx.font = font(size, 700);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(str, x + 6, y + 6);
  ctx.fillStyle = edge;
  for (let dx = -3; dx <= 3; dx += 3) for (let dy = -3; dy <= 3; dy += 3) ctx.fillText(str, x + dx, y + dy);
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
  // lichte bovenrand voor een metalen glans
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y - size * 0.75, W, size * 0.28); ctx.clip();
  ctx.fillStyle = '#fff2b8'; ctx.fillText(str, x, y);
  ctx.restore();
  ctx.textAlign = 'left';
}

// Paneel: donker hout/steen met gouden rand
function pixelPanel(ctx, x, y, w, h, alpha = 0.92) {
  x = Math.round(x); y = Math.round(y);
  pxRect(ctx, x, y, w, h, '#0c0a08');
  pxRect(ctx, x + PX, y + PX, w - 2 * PX, h - 2 * PX, '#8a6414');
  pxRect(ctx, x + PX, y + PX, w - 2 * PX, PX, '#e8bd3a');
  ctx.globalAlpha = alpha;
  pxRect(ctx, x + 2 * PX, y + 2 * PX, w - 4 * PX, h - 4 * PX, '#241e19');
  ctx.globalAlpha = 1;
  pxRect(ctx, x + 2 * PX, y + 2 * PX, w - 4 * PX, PX, 'rgba(255,255,255,0.06)');
  for (const [cx, cy] of [[x + PX, y + PX], [x + w - 2 * PX, y + PX], [x + PX, y + h - 2 * PX], [x + w - 2 * PX, y + h - 2 * PX]]) {
    pxRect(ctx, cx, cy, PX, PX, '#fff2b8');
  }
}

// Perkament (voor regels en het welkomstbord)
function parchment(ctx, x, y, w, h) {
  pxRect(ctx, x, y, w, h, '#2a1606');
  pxRect(ctx, x + PX, y + PX, w - 2 * PX, h - 2 * PX, '#c9a66b');
  pxRect(ctx, x + 2 * PX, y + 2 * PX, w - 4 * PX, h - 4 * PX, '#ecd9a8');
  pxRect(ctx, x + 2 * PX, y + h - 4 * PX, w - 4 * PX, PX * 2, '#d8bf86');
  const r = mulberry32(Math.round(x * 7 + y));
  for (let i = 0; i < w * h / 900; i++) {
    pxRect(ctx, x + 3 * PX + Math.floor(r() * (w - 6 * PX) / PX) * PX, y + 3 * PX + Math.floor(r() * (h - 6 * PX) / PX) * PX, PX, PX, '#e0c995');
  }
}

function bar(ctx, x, y, w, h, frac, col, label) {
  pxRect(ctx, x, y, w, h, OUTLINE);
  pxRect(ctx, x + PX, y + PX, w - 2 * PX, h - 2 * PX, '#3a332c');
  const fw = Math.round((w - 2 * PX) * Math.max(0, Math.min(1, frac)) / PX) * PX;
  pxRect(ctx, x + PX, y + PX, fw, h - 2 * PX, col);
  pxRect(ctx, x + PX, y + PX, fw, PX, 'rgba(255,255,255,0.35)');
  if (label) text(ctx, label, x + w / 2, y + h - 4, 12, '#fff', 'center', 700);
}
