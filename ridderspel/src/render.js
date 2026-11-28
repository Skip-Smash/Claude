// ===== Tekenen van wereld en figuren (alles procedureel, geen plaatjes nodig) =====

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const a = c1.match(/\w\w/g).map(h => parseInt(h, 16));
  const b = c2.match(/\w\w/g).map(h => parseInt(h, 16));
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}

function drawBackground(ctx, g) {
  const dark = g.darkness();
  const dusk = Math.max(0, 1 - Math.abs(g.time - 0.68) / 0.06);
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, mixColor('#87c6eb', '#0b1230', dark));
  grad.addColorStop(1, mixColor('#cfe8f5', '#1c2448', dark));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  if (dusk > 0) {
    ctx.fillStyle = 'rgba(233,138,92,' + (dusk * 0.35) + ')';
    ctx.fillRect(0, 0, W, GROUND_Y);
  }

  // Zon / maan
  const t = g.time;
  if (!g.isNight) {
    const a = t / 0.7;
    ctx.fillStyle = '#ffe680';
    ctx.beginPath(); ctx.arc(80 + a * (W - 160), 260 - Math.sin(a * Math.PI) * 200, 26, 0, Math.PI * 2); ctx.fill();
  } else {
    const a = (t - 0.7) / 0.3;
    ctx.fillStyle = '#e8ecf5';
    ctx.beginPath(); ctx.arc(80 + a * (W - 160), 260 - Math.sin(a * Math.PI) * 200, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * dark) + ')';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 137.5) % W, sy = (i * 71.3) % 280;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Parallax bergen en heuvels
  const layers = [
    { f: 0.15, base: 330, amp: 70, col1: '#6f8fa8', col2: '#151c38', freq: 0.004 },
    { f: 0.4,  base: 390, amp: 40, col1: '#5d8a5a', col2: '#101a26', freq: 0.008 },
  ];
  for (const L of layers) {
    ctx.fillStyle = mixColor(L.col1, L.col2, dark);
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) {
      const wx = x + g.camX * L.f;
      const y = L.base - Math.sin(wx * L.freq) * L.amp - Math.sin(wx * L.freq * 2.7 + 1) * L.amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
}

function drawWorld(ctx, g) {
  const cam = g.camX, w = g.world;
  const visible = (x, ww) => x + ww > cam - 50 && x < cam + W + 50;

  // Bomen
  for (const t of w.trees) {
    if (!visible(t.x - 40, 80)) continue;
    const x = t.x - cam, s = t.s;
    ctx.fillStyle = '#5b3d24';
    ctx.fillRect(x - 6 * s, GROUND_Y - 70 * s, 12 * s, 70 * s);
    ctx.fillStyle = t.shade < 0.5 ? '#2f6b34' : '#3d7d3a';
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 85 * s, 32 * s, 0, Math.PI * 2);
    ctx.arc(x - 22 * s, GROUND_Y - 65 * s, 24 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, GROUND_Y - 65 * s, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grond
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#4c9a3f';
  ctx.fillRect(0, GROUND_Y, W, 10);
  ctx.fillStyle = '#5a3d26';
  for (const r of w.rocks) {
    if (!visible(r.x, r.w)) continue;
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath(); ctx.ellipse(r.x - cam, GROUND_Y + 2, r.w / 2, r.w / 3, 0, Math.PI, 0); ctx.fill();
  }
  if (cam < 10) { ctx.fillStyle = '#333'; ctx.fillRect(-cam, 0, 4, GROUND_Y); }

  // Platforms
  for (const p of w.platforms) {
    if (!visible(p.x, p.w)) continue;
    const x = p.x - cam;
    ctx.fillStyle = '#7a5532'; ctx.fillRect(x, p.y, p.w, p.h);
    ctx.fillStyle = '#9b7046'; ctx.fillRect(x, p.y, p.w, 4);
    ctx.fillStyle = '#5a3d22';
    for (let i = 20; i < p.w; i += 30) ctx.fillRect(x + i, p.y + 4, 2, p.h - 4);
  }

  // Putten
  for (const well of w.wells) {
    if (!visible(well.x, well.w)) continue;
    const x = well.x - cam, y = well.y;
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(x + 4, y, 5, 40); ctx.fillRect(x + well.w - 9, y, 5, 40);
    ctx.fillStyle = '#8b3a2a';
    ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x + well.w / 2, y - 14); ctx.lineTo(x + well.w + 6, y + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8d9096'; ctx.fillRect(x, y + 36, well.w, 28);
    ctx.fillStyle = '#6c6f75';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + i * 14 + (i % 2) * 4, y + 44 + (i % 2) * 8, 10, 2);
    ctx.fillStyle = well.lastDay < g.day ? '#3a8fd6' : '#2a2a2a';
    ctx.fillRect(x + 4, y + 36, well.w - 8, 4);
  }

  // Kisten
  const bandCol = { 1: '#b07a3c', 2: '#c8ced4', 3: '#e0b532' };
  for (const c of w.chests) {
    if (!visible(c.x, c.w)) continue;
    const x = c.x - cam, y = c.y;
    ctx.fillStyle = '#6e4423'; ctx.fillRect(x, y + 10, c.w, c.h - 10);
    if (c.open) {
      ctx.fillStyle = '#1e140b'; ctx.fillRect(x + 3, y + 10, c.w - 6, 5);
      ctx.fillStyle = '#7d4f29'; ctx.fillRect(x, y - 6, c.w, 8);
    } else {
      ctx.fillStyle = '#7d4f29'; ctx.fillRect(x, y, c.w, 12);
      ctx.fillStyle = bandCol[c.tier];
      ctx.fillRect(x + c.w / 2 - 4, y + 8, 8, 8);
    }
    ctx.fillStyle = bandCol[c.tier];
    ctx.fillRect(x + 6, y + 10, 4, c.h - 10); ctx.fillRect(x + c.w - 10, y + 10, 4, c.h - 10);
  }
}

function drawKnight(ctx, p, x, y) {
  ctx.save();
  if (p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0) ctx.globalAlpha = 0.45;
  const f = p.facing;
  const armor = p.armor ? ITEMS[p.armor] : null;
  const bodyCol = armor ? armor.color : '#6d4c33';
  const swing = p.onGround && Math.abs(p.vx) > 10 ? Math.sin(p.walkAnim) * 5 : 0;

  // Benen
  ctx.fillStyle = armor && armor.tier >= 2 ? '#6c757d' : '#3b3b45';
  ctx.fillRect(x + 6 + swing, y + 40, 7, 16);
  ctx.fillRect(x + 15 - swing, y + 40, 7, 16);
  // Lijf
  ctx.fillStyle = bodyCol; ctx.fillRect(x + 3, y + 18, 22, 24);
  if (armor && armor.tier === 3) { ctx.fillStyle = '#c9a227'; ctx.fillRect(x + 13, y + 18, 2, 18); }
  if (armor && armor.tier === 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 3, y + 21 + i * 5, 22, 1);
  }
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 3, y + 36, 22, 4);
  // Helm
  ctx.fillStyle = armor && armor.tier >= 2 ? bodyCol : '#9aa0a6';
  ctx.fillRect(x + 5, y + 1, 18, 18);
  ctx.fillStyle = '#1b1b1f';
  ctx.fillRect(f > 0 ? x + 14 : x + 6, y + 8, 8, 3);
  ctx.fillStyle = '#c0392b'; ctx.fillRect(x + 11, y - 5, 6, 7);

  // Zwaard
  const wpn = ITEMS[p.weapon];
  const hx = x + 14 + f * 11, hy = y + 28;
  let ang = 0.5;
  if (p.attackT > 0) {
    const prog = 1 - p.attackT / 0.25;
    ang = -1.3 + prog * 3.2;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - prog)) + ')';
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (f > 0) ctx.arc(hx, hy, 36, -Math.PI / 2 - 1.3, -Math.PI / 2 + ang);
    else ctx.arc(hx, hy, 36, -Math.PI / 2 - ang, -Math.PI / 2 + 1.3);
    ctx.stroke();
  }
  ctx.translate(hx, hy); ctx.scale(f, 1); ctx.rotate(ang);
  ctx.fillStyle = wpn.color; ctx.fillRect(-2, -38, 4, 32);
  if (wpn.tier === 3) { ctx.fillStyle = 'rgba(127,212,255,0.35)'; ctx.fillRect(-4, -40, 8, 36); }
  ctx.fillStyle = '#c9a227'; ctx.fillRect(-7, -7, 14, 3);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-1.5, -4, 3, 9);
  ctx.restore();
}

function drawCreature(ctx, c, x, y) {
  ctx.save();
  const f = c.facing;
  const hurt = c.hurt > 0;
  const leg = Math.sin(c.anim) * 4;
  if (c.type === 'wolf') {
    const col = hurt ? '#fff' : '#7d858c';
    ctx.fillStyle = col;
    ctx.fillRect(x + 8 + leg, y + 16, 5, 10); ctx.fillRect(x + 32 - leg, y + 16, 5, 10);
    ctx.beginPath(); ctx.ellipse(x + c.w / 2, y + 12, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    const hx = f > 0 ? x + c.w - 6 : x - 6;
    ctx.fillRect(hx, y + 2, 14, 11);
    ctx.fillRect(f > 0 ? hx + 10 : hx - 4, y + 6, 8, 6);
    ctx.beginPath(); ctx.moveTo(hx + 2, y + 2); ctx.lineTo(hx + 5, y - 5); ctx.lineTo(hx + 8, y + 2); ctx.fill();
    ctx.fillRect(f > 0 ? x - 8 : x + c.w, y + 6, 10, 4);
    ctx.fillStyle = c.state === 'chase' ? '#ff4040' : '#ffd24a';
    ctx.fillRect(f > 0 ? hx + 9 : hx + 2, y + 5, 3, 3);
  } else if (c.type === 'zwijn') {
    const col = hurt ? '#fff' : '#6e4b3a';
    ctx.fillStyle = col;
    ctx.fillRect(x + 8 + leg, y + 22, 6, 10); ctx.fillRect(x + 38 - leg, y + 22, 6, 10);
    ctx.beginPath(); ctx.ellipse(x + c.w / 2, y + 15, 25, 13, 0, 0, Math.PI * 2); ctx.fill();
    const hx = f > 0 ? x + c.w - 10 : x - 8;
    ctx.fillRect(hx, y + 6, 18, 16);
    ctx.fillStyle = hurt ? '#fff' : '#b58472';
    ctx.fillRect(f > 0 ? hx + 14 : hx - 4, y + 12, 8, 8);
    ctx.fillStyle = '#f2ecd8';
    ctx.fillRect(f > 0 ? hx + 12 : hx, y + 19, 4, 6);
    ctx.fillStyle = '#111'; ctx.fillRect(f > 0 ? hx + 10 : hx + 5, y + 10, 3, 3);
    if (c.state === 'charge') {
      ctx.fillStyle = 'rgba(200,180,150,0.6)';
      ctx.fillRect(f > 0 ? x - 14 : x + c.w + 4, y + 26, 10, 4);
    }
  } else if (c.type === 'skelet') {
    const col = hurt ? '#ff9a9a' : '#e8e6dc';
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 13, y + 9, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x + (f > 0 ? 13 : 7), y + 6, 4, 4);
    ctx.beginPath();
    ctx.moveTo(x + 13, y + 18); ctx.lineTo(x + 13, y + 34);
    for (let i = 0; i < 3; i++) { ctx.moveTo(x + 6, y + 22 + i * 4); ctx.lineTo(x + 20, y + 22 + i * 4); }
    ctx.moveTo(x + 13, y + 34); ctx.lineTo(x + 7 + leg, y + 52);
    ctx.moveTo(x + 13, y + 34); ctx.lineTo(x + 19 - leg, y + 52);
    ctx.stroke();
    ctx.strokeStyle = '#8a6d4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 13 + f * 8, y + 28); ctx.lineTo(x + 13 + f * 22, y + 10); ctx.stroke();
  }
  ctx.restore();

  if (c.hp < c.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, y - 10, c.w, 5);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(x, y - 10, c.w * (c.hp / c.maxHp), 5);
  }
}

function drawNightOverlay(ctx, g) {
  const dark = g.darkness();
  if (dark <= 0) return;
  const p = g.player;
  const px = p.x - g.camX + p.w / 2, py = p.y + p.h / 2;
  const grad = ctx.createRadialGradient(px, py, 40, px, py, 300);
  grad.addColorStop(0, 'rgba(5,8,25,' + (dark * 0.1) + ')');
  grad.addColorStop(1, 'rgba(5,8,25,' + (dark * 0.68) + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}
