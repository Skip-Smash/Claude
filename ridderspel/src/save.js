// ===== Spelers & opslaan (localStorage in de browser) =====
// Elke speler (naam) heeft een eigen opslag. Alles staat op dit apparaat.

const PROFILES_KEY = 'laatste-ridder-profielen';
const OLD_SAVE_KEY = 'laatste-ridder-save'; // opslag uit de eerste versie (zonder namen)
const SAVE_VERSION = 3;
const AUTOSAVE_INTERVAL = 30; // seconden
const MAX_PROFILES = 5;

function storageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function storageSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function storageDel(k) { try { localStorage.removeItem(k); } catch (e) { /* niets aan te doen */ } }

function readProfiles() {
  try {
    const d = JSON.parse(storageGet(PROFILES_KEY));
    if (d && Array.isArray(d.list)) return d;
  } catch (e) { /* kapot: opnieuw beginnen */ }
  return { list: [], last: null };
}
let profiles = readProfiles();
let currentPlayer = profiles.list.includes(profiles.last) ? profiles.last : null;

function writeProfiles() { storageSet(PROFILES_KEY, JSON.stringify(profiles)); }
function saveKey(name) { return 'laatste-ridder-save:' + name.toLowerCase(); }

function validateName(raw) {
  const name = (raw || '').trim().replace(/\s+/g, ' ');
  if (!name) return { error: 'Vul een naam in.' };
  if (name.length > 12) return { error: 'Maximaal 12 tekens.' };
  if (!/^[\p{L}\p{N} _-]+$/u.test(name)) return { error: 'Alleen letters, cijfers en spaties.' };
  if (profiles.list.some(n => n.toLowerCase() === name.toLowerCase())) return { error: 'Die naam bestaat al.' };
  return { name };
}

function addProfile(name) {
  // De allereerste speler neemt een eventuele oude opslag (van vóór de namen) over
  if (profiles.list.length === 0) {
    const old = storageGet(OLD_SAVE_KEY);
    if (old) { storageSet(saveKey(name), old); storageDel(OLD_SAVE_KEY); }
  }
  profiles.list.push(name);
  selectProfile(name);
}
function selectProfile(name) { currentPlayer = name; profiles.last = name; writeProfiles(); }
function removeProfile(name) {
  profiles.list = profiles.list.filter(n => n !== name);
  storageDel(saveKey(name));
  if (currentPlayer === name) currentPlayer = null;
  if (profiles.last === name) profiles.last = null;
  writeProfiles();
}

function saveGame(g) {
  if (!currentPlayer) return false;
  const p = g.player;
  const data = {
    v: SAVE_VERSION,
    savedAt: Date.now(),
    seed: g.world.seed,
    day: g.day, time: g.time,
    eaten: g.eaten, drunk: g.drunk,
    kills: g.kills,
    player: {
      x: p.x, y: p.y, facing: p.facing,
      hp: p.hp, maxHp: p.maxHp,
      level: p.level, xp: p.xp, gold: p.gold,
      weapon: p.weapon, armor: p.armor, shield: p.shield, boots: p.boots,
      buffs: p.buffs,
      slots: p.inv.slots,
    },
    wells: g.world.wells.map(w => w.lastDay),
    chests: g.world.chests.map(c => c.open),
    pickups: g.pickups.map(it => ({ id: it.id, n: it.n, x: it.x, y: it.y })),
  };
  return storageSet(saveKey(currentPlayer), JSON.stringify(data));
}

function readSave(name = currentPlayer) {
  if (!name) return null;
  try {
    const d = JSON.parse(storageGet(saveKey(name)));
    if (!d || ![1, 2, 3].includes(d.v) || !d.player) return null;
    return d;
  } catch (e) {
    return null;
  }
}

function deleteSave(name = currentPlayer) { if (name) storageDel(saveKey(name)); }

function loadGame(d) {
  const g = new Game(d.seed, false);
  const p = g.player, s = d.player;
  const valid = (id, type) => typeof id === 'string' && ITEMS[id] && (!type || ITEMS[id].type === type);

  g.day = d.day; g.time = d.time;
  g.eaten = d.eaten; g.drunk = d.drunk;
  g.kills = d.kills || 0;
  g.nightAnnounced = g.isNight;
  g.hungerWarned = g.time > 0.55;

  p.x = s.x; p.y = s.y; p.facing = s.facing || 1;
  p.hp = s.hp; p.maxHp = s.maxHp;
  p.level = s.level; p.xp = s.xp;
  p.gold = s.gold || 0;
  p.weapon = valid(s.weapon, 'weapon') ? s.weapon : 'zwaard_hout';
  p.armor = valid(s.armor, 'armor') ? s.armor : null;
  p.shield = s.shield === undefined ? 'schild_hout' : (valid(s.shield, 'shield') ? s.shield : null); // v1 had nog geen schild
  p.boots = valid(s.boots, 'boots') ? s.boots : null;
  p.buffs = { kracht: (s.buffs && s.buffs.kracht) || 0 };
  p.inv.slots = p.inv.slots.map((_, i) => {
    const it = s.slots[i];
    return it && valid(it.id) && it.n > 0 ? { id: it.id, n: Math.min(it.n, ITEMS[it.id].stack || 1) } : null;
  });

  // De wereld wordt uit dezelfde 'seed' opnieuw opgebouwd; daarna zetten we kisten/putten terug
  (d.wells || []).forEach((v, i) => { if (g.world.wells[i]) g.world.wells[i].lastDay = v; });
  // oudere opslag: de wereld ziet er nu anders uit (heuvels), dus zet de ridder netjes op de grond
  if (d.v !== SAVE_VERSION) p.y = g.world.groundUnder(p.x, p.x + p.w) - p.h;
  if (d.v === SAVE_VERSION) (d.chests || []).forEach((v, i) => { if (g.world.chests[i]) g.world.chests[i].open = v; });
  for (const it of d.pickups || []) {
    if (valid(it.id) || it.id === 'goud') g.pickups.push({ id: it.id, n: it.n, x: it.x, y: it.y, w: 20, h: 20, vx: 0, vy: 0, age: 1 });
  }

  g.camX = Math.max(0, Math.min(WORLD_W - W, p.x + p.w / 2 - W / 2));
  g.msg('Welkom terug, ' + currentPlayer + '! Dag ' + g.day + ', level ' + p.level + '.', COL.parchment);
  return g;
}

function saveAgeText(ts) {
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return 'zojuist';
  if (min < 60) return min + ' min geleden';
  const h = Math.round(min / 60);
  if (h < 24) return h + ' uur geleden';
  return Math.round(h / 24) + ' dag(en) geleden';
}
