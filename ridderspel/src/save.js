// ===== Opslaan & laden (localStorage in de browser) =====

const SAVE_KEY = 'laatste-ridder-save';
const SAVE_VERSION = 1;
const AUTOSAVE_INTERVAL = 30; // seconden

function saveGame(g) {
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
      level: p.level, xp: p.xp,
      weapon: p.weapon, armor: p.armor,
      slots: p.inv.slots,
    },
    wells: g.world.wells.map(w => w.lastDay),
    chests: g.world.chests.map(c => c.open),
    pickups: g.pickups.map(it => ({ id: it.id, n: it.n, x: it.x, y: it.y })),
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false; // bijv. privévenster of opslag geblokkeerd
  }
}

function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d || d.v !== SAVE_VERSION || !d.player) return null;
    return d;
  } catch (e) {
    return null;
  }
}

function deleteSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* niets aan te doen */ }
}

function loadGame(d) {
  const g = new Game(d.seed, false);
  const p = g.player, s = d.player;
  const validItem = id => typeof id === 'string' && ITEMS[id];

  g.day = d.day; g.time = d.time;
  g.eaten = d.eaten; g.drunk = d.drunk;
  g.kills = d.kills || 0;
  g.nightAnnounced = g.isNight;
  g.hungerWarned = g.time > 0.55;

  p.x = s.x; p.y = s.y; p.facing = s.facing || 1;
  p.hp = s.hp; p.maxHp = s.maxHp;
  p.level = s.level; p.xp = s.xp;
  p.weapon = validItem(s.weapon) ? s.weapon : 'zwaard_hout';
  p.armor = validItem(s.armor) ? s.armor : null;
  p.inv.slots = p.inv.slots.map((_, i) => {
    const it = s.slots[i];
    return it && validItem(it.id) && it.n > 0 ? { id: it.id, n: it.n } : null;
  });

  (d.wells || []).forEach((v, i) => { if (g.world.wells[i]) g.world.wells[i].lastDay = v; });
  (d.chests || []).forEach((v, i) => { if (g.world.chests[i]) g.world.chests[i].open = v; });
  for (const it of d.pickups || []) {
    if (validItem(it.id)) g.pickups.push({ id: it.id, n: it.n, x: it.x, y: it.y, w: 20, h: 20, vx: 0, vy: 0, age: 1 });
  }

  g.camX = Math.max(0, Math.min(WORLD_W - W, p.x + p.w / 2 - W / 2));
  g.msg('Welkom terug! Dag ' + g.day + ', level ' + p.level + '.', '#f3e3b5');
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
