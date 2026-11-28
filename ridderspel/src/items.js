// ===== Items & inventaris =====

const ITEMS = {
  vlees:        { name: 'Vlees',          type: 'food',   stack: 20, heal: 15, desc: 'Eet er minstens 5 per dag. +15 HP.' },
  water:        { name: 'Glas water',     type: 'drink',  stack: 10, heal: 5,  desc: 'Drink er minstens 1 per dag. +5 HP.' },

  zwaard_hout:  { name: 'Houten zwaard',  type: 'weapon', tier: 0, dmg: 8,  color: '#a0703c', desc: 'Beter dan niets.' },
  zwaard_ijzer: { name: 'IJzeren zwaard', type: 'weapon', tier: 1, dmg: 15, color: '#b8bcc2', desc: 'Degelijk smeedwerk.' },
  zwaard_staal: { name: 'Stalen zwaard',  type: 'weapon', tier: 2, dmg: 24, color: '#e6ecf2', desc: 'Scherp en licht.' },
  zwaard_rune:  { name: 'Runenzwaard',    type: 'weapon', tier: 3, dmg: 36, color: '#7fd4ff', desc: 'Gloeit in het donker.' },

  harnas_leer:  { name: 'Leren harnas',   type: 'armor',  tier: 1, def: 2,  color: '#8b5a2b', desc: 'Licht en soepel.' },
  harnas_malie: { name: 'Maliënkolder',   type: 'armor',  tier: 2, def: 5,  color: '#9aa4ab', desc: 'Ringen van ijzer.' },
  harnas_plaat: { name: 'Plaatharnas',    type: 'armor',  tier: 3, def: 9,  color: '#e3e8ec', desc: 'Echte riddersuitrusting.' },
};

// Welke uitrusting je kunt vinden per niveau (verder in de wereld = beter)
const GEAR_BY_TIER = {
  1: ['zwaard_ijzer', 'harnas_leer'],
  2: ['zwaard_staal', 'harnas_malie'],
  3: ['zwaard_rune', 'harnas_plaat'],
};

class Inventory {
  constructor(size) {
    this.slots = new Array(size).fill(null);
  }

  // Voegt items toe, geeft terug hoeveel er NIET pasten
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

  count(id) {
    return this.slots.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  }

  hasSpace() {
    return this.slots.some(s => !s);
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

// Tekent een item-icoon (32x32 ontwerp, geschaald naar s)
function drawItemIcon(ctx, id, x, y, s) {
  const it = ITEMS[id];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 32, s / 32);
  if (id === 'vlees') {
    ctx.fillStyle = '#f5f0e1';
    ctx.fillRect(17, 17, 10, 4);
    ctx.beginPath(); ctx.arc(28, 16, 3, 0, Math.PI * 2); ctx.arc(28, 22, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a83a27';
    ctx.beginPath(); ctx.ellipse(13, 14, 11, 9, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9634a';
    ctx.beginPath(); ctx.ellipse(10, 11, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'water') {
    ctx.fillStyle = '#3a8fd6';
    ctx.beginPath(); ctx.moveTo(10, 13); ctx.lineTo(22, 13); ctx.lineTo(21, 27); ctx.lineTo(11, 27); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8f2f8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 5); ctx.lineTo(24, 5); ctx.lineTo(22, 28); ctx.lineTo(10, 28); ctx.closePath(); ctx.stroke();
  } else if (it.type === 'weapon') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = it.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(10, 22); ctx.lineTo(27, 5); ctx.stroke();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, 17); ctx.lineTo(15, 26); ctx.stroke();
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(9, 23); ctx.lineTo(4, 28); ctx.stroke();
  } else if (it.type === 'armor') {
    ctx.fillStyle = it.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, 8); ctx.lineTo(12, 4); ctx.lineTo(16, 7); ctx.lineTo(20, 4); ctx.lineTo(26, 8);
    ctx.lineTo(24, 16); ctx.lineTo(23, 28); ctx.lineTo(9, 28); ctx.lineTo(8, 16); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (it.tier === 3) { ctx.strokeStyle = '#c9a227'; ctx.beginPath(); ctx.moveTo(16, 8); ctx.lineTo(16, 27); ctx.stroke(); }
  }
  ctx.restore();
}
