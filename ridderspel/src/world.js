// ===== Wereld: terrein, putten, kisten =====

const GROUND_Y = 460;
const WORLD_W = 9000;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hoe verder naar rechts, hoe beter de buit (en hoe sterker de wezens)
function tierAt(x) {
  return Math.min(3, 1 + Math.floor(x / 3000));
}

class World {
  constructor(seed) {
    this.seed = seed;
    const rng = mulberry32(seed);
    this.platforms = [];
    this.wells = [];
    this.chests = [];
    this.trees = [];
    this.rocks = [];

    // Zwevende platforms
    let x = 500;
    while (x < WORLD_W - 400) {
      const w = 120 + rng() * 160;
      const y = GROUND_Y - 90 - rng() * 110;
      this.platforms.push({ x, y, w, h: 16 });
      x += 320 + rng() * 420;
    }

    // Waterputten (vullen elke dag opnieuw)
    for (let wx = 650; wx < WORLD_W - 200; wx += 1300 + rng() * 500) {
      this.wells.push({ x: wx, y: GROUND_Y - 64, w: 56, h: 64, lastDay: 0 });
    }

    // Schatkisten met wapens/harnassen
    const n = 10;
    for (let i = 0; i < n; i++) {
      const cx = 1000 + i * ((WORLD_W - 1400) / n) + rng() * 300;
      const near = this.platforms.filter(p => Math.abs(p.x - cx) < 350);
      let chest;
      if (near.length && rng() < 0.5) {
        const p = near[Math.floor(rng() * near.length)];
        chest = { x: p.x + p.w / 2 - 20, y: p.y - 30 };
      } else {
        chest = { x: cx, y: GROUND_Y - 30 };
      }
      Object.assign(chest, { w: 40, h: 30, open: false });
      chest.tier = tierAt(chest.x);
      this.chests.push(chest);
    }

    // Decoratie
    for (let tx = 100; tx < WORLD_W; tx += 140 + rng() * 260) {
      this.trees.push({ x: tx, s: 0.7 + rng() * 0.6, shade: rng() });
    }
    for (let rx = 50; rx < WORLD_W; rx += 200 + rng() * 400) {
      this.rocks.push({ x: rx, w: 14 + rng() * 22 });
    }
  }
}
