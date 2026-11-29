// ===== Wereld: heuvelachtig terrein, putten, kisten, handelaars =====

const GROUND_Y = 459;     // basishoogte van de grond (veelvoud van PX)
const GROUND_MIN = GROUND_Y - 150; // hoogste stuk grond
const GROUND_MAX = GROUND_Y + 18;  // laagste stuk grond
const MAX_STEP = 105;     // grootste hoogteverschil: altijd te halen met een gewone sprong (~128px)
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
    this.ground = [];     // aaneengesloten stukken grond: { x0, x1, y }
    this.platforms = [];
    this.wells = [];
    this.chests = [];
    this.trees = [];
    this.bushes = [];
    this.rocks = [];
    this.merchants = [];

    // --- Terrein: stukken grond op verschillende hoogtes ---
    this.ground.push({ x0: 0, x1: 780, y: GROUND_Y }); // vlak begin
    let x = 780, y = GROUND_Y;
    while (x < WORLD_W) {
      const w = snap(170 + rng() * 360);
      const r = rng();
      let dy = 0;
      if (r < 0.4) dy = 18 + rng() * 21;        // klein stapje
      else if (r < 0.75) dy = 45 + rng() * 33;  // flinke stap
      else if (r < 0.9) dy = 84 + rng() * 21;   // hoge stap (springen!)
      if (rng() < 0.5) dy = -dy;
      let ny = snap(Math.max(GROUND_MIN, Math.min(GROUND_MAX, y + dy)));
      if (Math.abs(ny - y) > MAX_STEP) ny = y + Math.sign(ny - y) * snap(MAX_STEP - 3);
      y = ny;
      this.ground.push({ x0: x, x1: Math.min(WORLD_W, x + w), y });
      x += w;
    }

    // --- Handelaars: één bij de start, één ver weg ---
    for (const mx of [360, 6300]) {
      const m = { w: 30 * PX, h: 22 * PX, tier: tierAt(mx) };
      m.x = this.placeFlat(mx, m.w);
      m.y = this.groundAt(m.x + 1) - m.h;
      this.merchants.push(m);
    }
    const nearObj = x => this.merchants.some(m => Math.abs(m.x + m.w / 2 - x) < 170);

    // --- Waterputten: weinig, dus goed zoeken ---
    for (let wx = 1500 + rng() * 600; wx < WORLD_W - 300; wx += 2400 + rng() * 900) {
      let px = wx;
      while (nearObj(px)) px += 150;
      const well = { w: 20 * PX, h: 21 * PX, lastDay: 0 };
      well.x = this.placeFlat(px, well.w);
      well.y = this.groundAt(well.x + 1) - well.h;
      this.wells.push(well);
    }

    // --- Hoge plekken: alleen bereikbaar met een dubbele sprong ---
    this.highSpots = [];
    for (let hx = 1700 + rng() * 500; hx < WORLD_W - 400; hx += 1300 + rng() * 900) {
      const w = snap(110 + rng() * 40);
      // Zoek in de buurt het hoogste stuk grond dat breed genoeg is, en hang de plek daarboven.
      // Dan is er geen hoger stuk grond in de buurt vanwaar je hem met één sprong haalt.
      let best = null;
      for (const g of this.ground) {
        if (g.x1 < hx - 600 || g.x0 > hx + 600 || g.x1 - g.x0 < w + 40) continue;
        if (!best || g.y < best.y) best = g;
      }
      if (!best) continue;
      const sx = snap(Math.max(best.x0 + 20, Math.min(best.x1 - w - 20, hx)));
      const top = this.groundUnder(sx - 260, sx + w + 260);
      if (top !== best.y) continue; // er ligt toch hogere grond vlakbij: sla deze plek over
      const py = snap(Math.max(110, top - 210));
      if (this.highSpots.some(h => Math.abs(h.x - sx) < 700)) continue;
      this.highSpots.push({ x: sx, w, y: py });
    }

    // --- Gewone zwevende platforms (niet te dicht bij hoge plekken) ---
    x = 560;
    while (x < WORLD_W - 400) {
      const w = snap(120 + rng() * 160);
      const nearHigh = this.highSpots.some(h => x + w > h.x - 260 && x < h.x + h.w + 260);
      if (!nearHigh) {
        const base = this.groundUnder(x, x + w);
        const py = snap(Math.max(150, base - 90 - rng() * 100));
        this.platforms.push({ x: snap(x), y: py, w, h: 5 * PX });
      }
      x += 320 + rng() * 420;
    }
    for (const h of this.highSpots) this.platforms.push({ x: h.x, y: h.y, w: h.w, h: 5 * PX, high: true });

    // --- Schatkisten ---
    const n = 11;
    for (let i = 0; i < n; i++) {
      let cx = 1000 + i * ((WORLD_W - 1400) / n) + rng() * 300;
      const near = this.platforms.filter(p => !p.high && Math.abs(p.x - cx) < 350);
      let chest = { w: 14 * PX, h: 10 * PX, open: false };
      if (near.length && rng() < 0.45) {
        const p = near[Math.floor(rng() * near.length)];
        chest.x = snap(p.x + p.w / 2 - 21); chest.y = p.y - chest.h;
      } else {
        while (nearObj(cx)) cx += 150;
        chest.x = this.placeFlat(cx, chest.w);
        chest.y = this.groundAt(chest.x + 1) - chest.h;
      }
      chest.tier = tierAt(chest.x);
      this.chests.push(chest);
    }
    // Op elke hoge plek staat een betere kist
    for (const h of this.highSpots) {
      this.chests.push({ x: snap(h.x + h.w / 2 - 21), y: h.y - 10 * PX, w: 14 * PX, h: 10 * PX, open: false, tier: Math.min(3, tierAt(h.x) + 1), high: true });
    }

    // --- Decoratie (niet op een randje) ---
    const onFlat = (x, w) => { const s = this.segAt(x); return x - 10 > s.x0 && x + w + 10 < s.x1; };
    for (let tx = 100; tx < WORLD_W; tx += 140 + rng() * 260) {
      if (onFlat(tx - 45, 90)) this.trees.push({ x: snap(tx), v: Math.floor(rng() * 3), y: this.groundAt(tx) });
    }
    for (let bx = 60; bx < WORLD_W; bx += 180 + rng() * 380) if (onFlat(bx, 48)) this.bushes.push({ x: snap(bx), y: this.groundAt(bx) });
    for (let rx = 50; rx < WORLD_W; rx += 220 + rng() * 420) if (onFlat(rx, 36)) this.rocks.push({ x: snap(rx), y: this.groundAt(rx) });
  }

  segAt(x) {
    const g = this.ground;
    let lo = 0, hi = g.length - 1;
    x = Math.max(0, Math.min(WORLD_W - 1, x));
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (g[mid].x1 <= x) lo = mid + 1; else hi = mid;
    }
    return g[lo];
  }

  groundAt(x) { return this.segAt(x).y; }

  // Hoogste grond (kleinste y) onder een stuk van x0 tot x1
  groundUnder(x0, x1) {
    let y = Infinity;
    for (let s = this.segAt(x0); ; ) {
      y = Math.min(y, s.y);
      if (s.x1 >= x1 || s.x1 >= WORLD_W) break;
      s = this.segAt(s.x1);
    }
    return y;
  }

  // Schuift iets van breedte w naar een plek waar het helemaal op vlakke grond staat
  placeFlat(x, w) {
    let s = this.segAt(x);
    for (let tries = 0; tries < 40; tries++) {
      if (s.x1 - s.x0 >= w + 24) return snap(Math.max(s.x0 + 12, Math.min(s.x1 - w - 12, x)));
      s = this.segAt(s.x1);
      x = s.x0;
    }
    return snap(x);
  }
}
