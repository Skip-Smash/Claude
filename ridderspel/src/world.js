// ===== Wereld: terrein, putten, kisten, handelaars =====

const GROUND_Y = 459;   // veelvoud van PX, zodat de pixels netjes op het raster vallen
const WORLD_W = 9000;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const snap = v => Math.round(v / PX) * PX;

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
    this.bushes = [];
    this.rocks = [];
    this.merchants = [];

    // Handelaars: één bij de start en verderop in elk gebied
    for (const mx of [360, 3150, 6150]) {
      this.merchants.push({ x: mx, y: GROUND_Y - 22 * PX, w: 30 * PX, h: 22 * PX, tier: tierAt(mx) });
    }
    const nearMerchant = x => this.merchants.some(m => Math.abs(m.x + m.w / 2 - x) < 170);

    // Zwevende platforms
    let x = 520;
    while (x < WORLD_W - 400) {
      const w = snap(120 + rng() * 160);
      const y = snap(GROUND_Y - 90 - rng() * 110);
      this.platforms.push({ x: snap(x), y, w, h: 5 * PX });
      x += 320 + rng() * 420;
    }

    // Waterputten (vullen elke dag opnieuw)
    for (let wx = 680; wx < WORLD_W - 200; wx += 1300 + rng() * 500) {
      let px = wx;
      while (nearMerchant(px)) px += 120;
      this.wells.push({ x: snap(px), y: GROUND_Y - 21 * PX, w: 20 * PX, h: 21 * PX, lastDay: 0 });
    }

    // Schatkisten
    const n = 12;
    for (let i = 0; i < n; i++) {
      let cx = 1000 + i * ((WORLD_W - 1400) / n) + rng() * 300;
      const near = this.platforms.filter(p => Math.abs(p.x - cx) < 350);
      let chest;
      if (near.length && rng() < 0.5) {
        const p = near[Math.floor(rng() * near.length)];
        chest = { x: snap(p.x + p.w / 2 - 21), y: p.y - 10 * PX };
      } else {
        while (nearMerchant(cx)) cx += 120;
        chest = { x: snap(cx), y: GROUND_Y - 10 * PX };
      }
      Object.assign(chest, { w: 14 * PX, h: 10 * PX, open: false });
      chest.tier = tierAt(chest.x);
      this.chests.push(chest);
    }

    // Decoratie
    for (let tx = 100; tx < WORLD_W; tx += 140 + rng() * 260) this.trees.push({ x: snap(tx), v: Math.floor(rng() * 3) });
    for (let bx = 60; bx < WORLD_W; bx += 180 + rng() * 380) this.bushes.push({ x: snap(bx) });
    for (let rx = 50; rx < WORLD_W; rx += 220 + rng() * 420) this.rocks.push({ x: snap(rx) });
  }
}
