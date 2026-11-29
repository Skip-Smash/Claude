// ===== Items, buit, winkel en inventaris =====

const ITEMS = {
  vlees:          { name: 'Vlees',          type: 'food',   stack: 20, heal: 15, meat: true, price: 6,  desc: 'Telt mee voor je 5 per dag. +15 HP.' },
  water:          { name: 'Glas water',     type: 'drink',  stack: 10, heal: 5,  price: 8,  desc: 'Je hebt er 1 per dag nodig. +5 HP.' },
  brood:          { name: 'Brood',          type: 'food',   stack: 10, heal: 20, price: 5,  desc: '+20 HP. Telt niet als vlees.' },
  appel:          { name: 'Appel',          type: 'food',   stack: 20, heal: 8,  price: 2,  desc: '+8 HP. Telt niet als vlees.' },
  kaas:           { name: 'Kaas',           type: 'food',   stack: 10, heal: 25, price: 8,  desc: '+25 HP. Telt niet als vlees.' },
  drank_genezing: { name: 'Genezingsdrank', type: 'potion', stack: 5,  heal: 60, price: 25, desc: '+60 HP in één slok.' },
  drank_kracht:   { name: 'Krachtdrank',    type: 'potion', stack: 5,  buff: 'kracht', duration: 45, price: 30, desc: '45 seconden lang 50% meer schade.' },

  zwaard_hout:  { name: 'Houten zwaard',  type: 'weapon', tier: 0, dmg: 8,  color: '#c8975a', dark: '#7a5530', price: 5,   desc: 'Beter dan niets.' },
  zwaard_ijzer: { name: 'IJzeren zwaard', type: 'weapon', tier: 1, dmg: 15, color: '#c9cfd5', dark: '#7d858c', price: 45,  desc: 'Degelijk smeedwerk.' },
  zwaard_staal: { name: 'Stalen zwaard',  type: 'weapon', tier: 2, dmg: 24, color: '#f0f4f8', dark: '#98a4ae', price: 100, desc: 'Scherp en licht.' },
  zwaard_rune:  { name: 'Runenzwaard',    type: 'weapon', tier: 3, dmg: 36, color: '#a5e6ff', dark: '#3d9cc9', price: 220, desc: 'Gloeit in het donker.' },

  harnas_leer:  { name: 'Leren harnas',   type: 'armor', tier: 1, def: 2, price: 40,  desc: 'Licht en soepel.' },
  harnas_malie: { name: 'Maliënkolder',   type: 'armor', tier: 2, def: 5, price: 90,  desc: 'Ringen van ijzer.' },
  harnas_plaat: { name: 'Plaatharnas',    type: 'armor', tier: 3, def: 9, price: 200, desc: 'Echte riddersuitrusting.' },

  schild_hout:   { name: 'Houten schild',  type: 'shield', tier: 1, def: 1, block: 0.5, price: 20,  desc: 'Blokkeert de helft van de schade.' },
  schild_ijzer:  { name: 'IJzeren schild', type: 'shield', tier: 2, def: 2, block: 0.7, price: 70,  desc: 'Blokkeert 70% van de schade.' },
  schild_ridder: { name: 'Riddersschild',  type: 'shield', tier: 3, def: 4, block: 0.9, price: 170, desc: 'Blokkeert 90% van de schade.' },

  laarzen_spring: { name: 'Springlaarzen', type: 'boots', tier: 1, jumps: 2, speed: 1, price: 120, color: '#2f8fd6', dark: '#1d5a8a', desc: 'Dubbel springen! Druk in de lucht nog een keer op springen.' },

  // ===== Legendarisch: alleen te krijgen van reuzenmonsters =====
  zwaard_regenboog:  { name: 'Regenboogzwaard',  type: 'weapon', tier: 4, dmg: 60, rainbow: true, legendary: true, price: 0, desc: 'Legendarisch! Elke klap is een regenboog.' },
  harnas_regenboog:  { name: 'Regenboogharnas',  type: 'armor',  tier: 4, def: 15, rainbow: true, legendary: true, price: 0, desc: 'Legendarisch! Glanst in alle kleuren.' },
  schild_regenboog:  { name: 'Regenboogschild',  type: 'shield', tier: 4, def: 7, block: 1, rainbow: true, legendary: true, price: 0, desc: 'Legendarisch! Blokkeert ALLES van voren.' },
  laarzen_regenboog: { name: 'Regenbooglaarzen', type: 'boots',  tier: 4, jumps: 3, speed: 1.3, rainbow: true, legendary: true, price: 0, desc: 'Legendarisch! Drie keer springen en 30% sneller.' },
};
const LEGENDARY = ['zwaard_regenboog', 'harnas_regenboog', 'schild_regenboog', 'laarzen_regenboog'];

// ===== Regenboogkleuren (in 12 stapjes, zodat de plaatjes gecachet kunnen worden) =====
function hueHex(h, s = 90, l = 60) {
  s /= 100; l /= 100;
  const f = n => { const k = (n + h / 30) % 12; const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}
function rainbowStep(offset = 0) { return ((Math.floor(performance.now() / 110 + offset) % 12) + 12) % 12; }
function rainbowAt(offset = 0, l = 60) { return hueHex(rainbowStep(offset) * 30, 90, l); }
function nameColor(id) { return ITEMS[id] && ITEMS[id].rainbow ? 'rainbow' : COL.gold; }

const EQUIP_TYPES = { weapon: 'weapon', armor: 'armor', shield: 'shield' };

// Uitrusting die je kunt vinden per niveau (verder in de wereld = beter)
const GEAR_BY_TIER = {
  1: ['zwaard_ijzer', 'harnas_leer', 'schild_hout', 'laarzen_spring'],
  2: ['zwaard_staal', 'harnas_malie', 'schild_ijzer', 'laarzen_spring'],
  3: ['zwaard_rune', 'harnas_plaat', 'schild_ridder', 'laarzen_spring'],
};
const FOODS = ['brood', 'appel', 'kaas', 'vlees'];

const SHOP_STOCK = {
  1: ['vlees', 'water', 'appel', 'brood', 'drank_genezing', 'schild_hout', 'zwaard_ijzer', 'harnas_leer'],
};
SHOP_STOCK[2] = SHOP_STOCK[1].concat(['kaas', 'drank_kracht', 'schild_ijzer', 'zwaard_staal', 'harnas_malie']);
SHOP_STOCK[3] = SHOP_STOCK[2].concat(['schild_ridder', 'zwaard_rune', 'harnas_plaat']);

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

// Wat er in een kist zit: altijd goud, plus uitrusting, een drankje of eten
function rollChestLoot(tier, high) {
  const loot = [['goud', randInt(4 * tier, 12 * tier) * (high ? 2 : 1)]];
  const r = high ? 0 : Math.random(); // kisten op hoge plekken hebben altijd uitrusting
  if (r < 0.35) loot.push([pick(GEAR_BY_TIER[tier]), 1]);
  else if (r < 0.6) loot.push([Math.random() < 0.65 ? 'drank_genezing' : 'drank_kracht', 1]);
  else loot.push([pick(FOODS), randInt(2, 3)]);
  if (Math.random() < 0.5) loot.push([pick(FOODS), randInt(1, 2)]);
  if (Math.random() < 0.3) loot.push(['water', 1]);
  return loot;
}

class Inventory {
  constructor(size) {
    this.slots = new Array(size).fill(null);
  }
  add(id, n = 1) {
    const max = ITEMS[id].stack || 1;
    for (const s of this.slots) {
      if (s && s.id === id && s.n < max) {
        const k = Math.min(n, max - s.n);
        s.n += k; n -= k;
        if (n === 0) return 0;
      }
    }
    for (let i = 0; i < this.slots.length; i++) {
      if (!this.slots[i]) {
        const k = Math.min(n, max);
        this.slots[i] = { id, n: k };
        n -= k;
        if (n === 0) return 0;
      }
    }
    return n;
  }
  hasRoomFor(id) {
    const max = ITEMS[id].stack || 1;
    return this.slots.some(s => !s || (s.id === id && s.n < max));
  }
  count(id) {
    return this.slots.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  }
  removeAt(i, n = 1) {
    const s = this.slots[i];
    if (!s) return false;
    s.n -= n;
    if (s.n <= 0) this.slots[i] = null;
    return true;
  }
  remove(id, n = 1) {
    if (this.count(id) < n) return false;
    for (let i = 0; i < this.slots.length && n > 0; i++) {
      const s = this.slots[i];
      if (s && s.id === id) {
        const k = Math.min(n, s.n);
        s.n -= k; n -= k;
        if (s.n <= 0) this.slots[i] = null;
      }
    }
    return true;
  }
}

// ===== Item-iconen (16x16 pixel-art) =====
const ICON_SWORD = [
  '..............kk',
  '.............kWk',
  '............kWwk',
  '...........kWwk.',
  '..........kWwk..',
  '.........kWwk...',
  '........kWwk....',
  '.......kWwk.....',
  '..kk..kWwk......',
  '..kgkkWwk.......',
  '...kgkwk........',
  '....kgk.........',
  '...kHkgk........',
  '..kHk.kgk.......',
  '.kHk...kk.......',
  '.kk.............',
];
const ICON_ARMOR = [
  '................',
  '..kkk......kkk..',
  '.kAAAkkkkkkAAAk.',
  '.kAaAAAAAAAAaAk.',
  '.kAaAAAgAAAAaAk.',
  '..kkAAAgAAAAkk..',
  '...kAAAgAAAak...',
  '...kAAAgAAAak...',
  '...kAaAgAAaAk...',
  '...kAaAgAaaAk...',
  '...kaaagaaaak...',
  '...kggggggggk...',
  '...kaaaaaaaak...',
  '....kkkkkkkk....',
  '................',
  '................',
];
const ICON_SHIELD = [
  '................',
  '..kkkkkkkkkkk...',
  '..ksssssssssk...',
  '..ksSSSxSSSsk...',
  '..ksSSSxSSSsk...',
  '..ksxxxxxxxsk...',
  '..ksSSSxSSSsk...',
  '..ksSSSxSSSsk...',
  '...ksSSxSSsk....',
  '...ksSSxSSsk....',
  '....ksSxSsk.....',
  '.....ksxsk......',
  '......ksk.......',
  '.......k........',
  '................',
  '................',
];
const ICON_MEAT = [
  '................',
  '....kkkk........',
  '..kkRRRRkk......',
  '.kRRrRRRRRk.....',
  '.kRrRRRRRRk.....',
  'kRRRRRRRRRRk....',
  'kRRRRRRRRRRk....',
  'kRRRRRRRRRdk....',
  '.kRRRRRRRddk....',
  '.kdRRRRRddk.....',
  '..kkddddkBBk....',
  '....kkkk.kBBk.kk',
  '..........kBBkBk',
  '...........kBBBk',
  '..........kBkkk.',
  '..........kk....',
];
const ICON_WATER = [
  '................',
  '..kkkkkkkkkkkk..',
  '..kGLLLLLLLLGk..',
  '..kGhLLLLLLLGk..',
  '..kGhLLLLLLLGk..',
  '...kGBBBBBBGk...',
  '...kGhBBBBBGk...',
  '...kGhBBBBBGk...',
  '...kGBBBBBBGk...',
  '....kGBBBBGk....',
  '....kGbbbbGk....',
  '....kGbbbbGk....',
  '....kGGGGGGk....',
  '.....kkkkkk.....',
  '................',
  '................',
];
const ICON_BREAD = [
  '................',
  '................',
  '................',
  '....kkkkkkk.....',
  '..kkYYYYYYYkk...',
  '.kYYyYYYyYYYYk..',
  'kYYyYYYyYYYyYYk.',
  'kYyYYYyYYYyYYYk.',
  'kYYYYYYYYYYYYYk.',
  'kOYYYYYYYYYYYOk.',
  '.kOOOOOOOOOOOk..',
  '..kkkkkkkkkkk...',
  '................',
  '................',
  '................',
  '................',
];
const ICON_APPLE = [
  '................',
  '.......kk.......',
  '......kTk.kk....',
  '.......kTkLLk...',
  '...kkkkkkkkk....',
  '..kRRRRkRRRRk...',
  '.kRrrRRRRRRRRk..',
  '.kRrRRRRRRRRRk..',
  '.kRRRRRRRRRRRk..',
  '.kRRRRRRRRRRRk..',
  '.kRRRRRRRRRRdk..',
  '..kRRRRRRRRdk...',
  '...kRRkkkRdk....',
  '....kkk.kkk.....',
  '................',
  '................',
];
const ICON_CHEESE = [
  '................',
  '................',
  '................',
  '...........kk...',
  '........kkkYYk..',
  '.....kkkYYYYYk..',
  '..kkkYYYYYYYYk..',
  '.kYYYYYYYYYYYk..',
  '.kkkkkkkkkkkkk..',
  '.kOOyOOOOOyOOk..',
  '.kOOOOOyOOOOOk..',
  '.kOyOOOOOOOyOk..',
  '.kOOOOOyOOOOOk..',
  '.kkkkkkkkkkkkk..',
  '................',
  '................',
];
const ICON_POTION = [
  '................',
  '......kkkk......',
  '......kCCk......',
  '.......kk.......',
  '......kGGk......',
  '.....kGLLGk.....',
  '....kGLLLLGk....',
  '...kGBBBBBBGk...',
  '...kGhBBBBBGk...',
  '...kGhBBBBBGk...',
  '...kGBBBBBBGk...',
  '...kGBBBBBbGk...',
  '....kGbbbbGk....',
  '.....kkkkkk.....',
  '................',
  '................',
];
const ICON_BOOTS = [
  '................',
  '...kkkkk........',
  '...kBBBk........',
  '...kBbBk...kk...',
  '...kBBBk..kWWk..',
  '...kBbBk.kWWWk..',
  '...kBBBk.kWWk...',
  '...kBBBkkkkk....',
  '...kBBBBBBBk....',
  '..kBBBBBBBBBk...',
  '..kBBBBBBBBBBk..',
  '..kssssssssssk..',
  '..kkkkkkkkkkkk..',
  '................',
  '................',
  '................',
];
const ICON_COIN = [
  '................',
  '................',
  '....kkkkkk......',
  '...kYYYYYYk.....',
  '..kYyyyyyYOk....',
  '..kYyYYYYyOk....',
  '..kYyYOOYyOk....',
  '..kYyYOOYyOk....',
  '..kYyYYYYyOk....',
  '..kYyyyyyYOk....',
  '...kOOOOOOk.....',
  '....kkkkkk......',
  '................',
  '................',
  '................',
  '................',
];

const GLASS = { G: '#dff1fb', L: '#b9dcef', h: '#ffffff' };
const ICONS = {
  vlees: [ICON_MEAT, { R: '#b5442f', r: '#e07a5f', d: '#7a2a1c', B: '#f2ead7' }],
  water: [ICON_WATER, Object.assign({ B: '#3a8fd6', b: '#2a6aa6' }, GLASS)],
  brood: [ICON_BREAD, { Y: '#d9a24a', y: '#f3d08a', O: '#9a6420' }],
  appel: [ICON_APPLE, { R: '#d0342c', r: '#f07a6a', d: '#8a1f1a', T: '#5a3a1e', L: '#5aa83c' }],
  kaas: [ICON_CHEESE, { Y: '#f2c84b', y: '#c99a2e', O: '#e0b032' }],
  drank_genezing: [ICON_POTION, Object.assign({ C: '#8a5a30', B: '#d0342c', b: '#8a1f1a' }, GLASS)],
  drank_kracht: [ICON_POTION, Object.assign({ C: '#8a5a30', B: '#f08a24', b: '#a8560e' }, GLASS)],
  goud: [ICON_COIN, { Y: '#f2c84b', y: '#ffe9a0', O: '#b8862a' }],
};

function iconFor(id) {
  const it = ITEMS[id];
  if (it && it.rainbow) return rainbowIcon(id, it);
  if (ICONS[id]) return ICONS[id];
  if (it.type === 'weapon') return ICONS[id] = [ICON_SWORD, { W: it.color, w: it.dark, g: '#c9a227', H: '#5a3a1e' }];
  if (it.type === 'armor') { const p = ARMOR_PAL[id]; return ICONS[id] = [ICON_ARMOR, { A: p.A, a: p.a, g: p.g }]; }
  if (it.type === 'shield') return ICONS[id] = [ICON_SHIELD, SHIELD_PAL[id]];
  if (it.type === 'boots') return ICONS[id] = [ICON_BOOTS, { B: it.color, b: it.dark, s: '#2a2a32', W: '#ffffff' }];
  return ICONS.goud;
}

function rainbowIcon(id, it) {
  const st = rainbowStep();
  const a = hueHex(st * 30, 90, 62), b = hueHex(st * 30, 85, 42), c = hueHex(((st + 4) % 12) * 30, 90, 60);
  if (it.type === 'weapon') return [ICON_SWORD, { W: a, w: c, g: '#e8bd3a', H: '#5a3a1e' }];
  if (it.type === 'armor') return [ICON_ARMOR, { A: a, a: b, g: c }];
  if (it.type === 'shield') return [ICON_SHIELD, { S: a, s: '#e8bd3a', x: '#ffffff' }];
  return [ICON_BOOTS, { B: a, b: c, s: '#2a2a32', W: '#ffffff' }];
}

// size bij voorkeur een veelvoud van 16 (16, 32, 48) voor scherpe pixels
function drawItemIcon(ctx, id, x, y, size) {
  const [grid, pal] = iconFor(id);
  drawSprite(ctx, grid, pal, x, y, size / 16);
  if (ITEMS[id] && ITEMS[id].legendary) {
    // twinkelende sterretjes rond legendarische items
    const t = performance.now() / 150, s = size / 16;
    for (let i = 0; i < 3; i++) {
      if ((Math.floor(t) + i * 2) % 5 > 2) continue;
      const sx = x + ((i * 7 + 3) % 15) * s, sy = y + ((i * 11 + 1) % 14) * s;
      pxRect(ctx, sx, sy, Math.max(2, s), Math.max(2, s), '#ffffff');
    }
  }
}
