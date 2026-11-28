// ===== HUD, inventaris-scherm en meldingen =====

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = 'rgba(15,12,10,' + alpha + ')';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, col, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(x, y, w, h);
  if (label) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h - 3);
    ctx.textAlign = 'left';
  }
}

function timeLabel(t) {
  if (t < 0.25) return 'Ochtend';
  if (t < 0.5) return 'Middag';
  if (t < 0.7) return 'Avond';
  return 'Nacht';
}

function drawHUD(ctx, g) {
  const p = g.player;
  panel(ctx, 10, 10, 312, 122);
  ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#f3e3b5';
  ctx.fillText('HP', 20, 31);
  bar(ctx, 50, 20, 260, 15, p.hp / p.maxHp, p.hp / p.maxHp > 0.3 ? '#3fae49' : '#d9433a', Math.ceil(p.hp) + ' / ' + p.maxHp);
  ctx.fillStyle = '#f3e3b5'; ctx.fillText('Lv ' + p.level, 16, 53);
  bar(ctx, 50, 43, 260, 12, p.xp / p.xpNeeded(), '#d9b23a', p.xp + ' / ' + p.xpNeeded() + ' XP');

  // Dag en tijd
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Dag ' + g.day + ' · ' + timeLabel(g.time), 20, 78);
  bar(ctx, 170, 68, 140, 10, g.time, g.isNight ? '#3b4a8a' : '#f0c040');

  // Dagelijkse behoeftes
  const meatOk = g.eaten >= MEAT_PER_DAY, waterOk = g.drunk >= WATER_PER_DAY;
  drawItemIcon(ctx, 'vlees', 18, 88, 26);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = meatOk ? '#6fdc6f' : '#ff8a7a';
  ctx.fillText(g.eaten + ' / ' + MEAT_PER_DAY + ' gegeten', 48, 107);
  drawItemIcon(ctx, 'water', 160, 88, 26);
  ctx.fillStyle = waterOk ? '#6fdc6f' : '#ff8a7a';
  ctx.fillText(g.drunk + ' / ' + WATER_PER_DAY + ' gedronken', 188, 107);

  // Opslag-indicator
  if (g.savedFlash > 0) {
    ctx.globalAlpha = Math.min(1, g.savedFlash);
    ctx.fillStyle = '#6fdc6f'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Opgeslagen', W - 14, 92); ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  // Uitrusting rechtsboven
  panel(ctx, W - 200, 10, 190, 64);
  drawItemIcon(ctx, p.weapon, W - 192, 18, 30);
  ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif';
  ctx.fillText(ITEMS[p.weapon].name, W - 156, 30);
  ctx.fillStyle = '#f3e3b5'; ctx.fillText('Schade ' + p.dmg, W - 156, 44);
  if (p.armor) drawItemIcon(ctx, p.armor, W - 192, 44, 26);
  ctx.fillStyle = '#fff';
  ctx.fillText((p.armor ? ITEMS[p.armor].name : 'Geen harnas') + ' · Verd. ' + p.def, W - 156, 64);

  // Sneltoetsbalk
  const hb = [['1', 'vlees'], ['2', 'water']];
  hb.forEach(([k, id], i) => {
    const x = W / 2 - 62 + i * 66, y = H - 62;
    panel(ctx, x, y, 58, 52, 0.6);
    drawItemIcon(ctx, id, x + 13, y + 8, 32);
    ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 11px sans-serif'; ctx.fillText(k, x + 5, y + 14);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText('x' + p.inv.count(id), x + 54, y + 48); ctx.textAlign = 'left';
  });
  if (touch.enabled) {
    // Inventaris-knop naast de sneltoetsen (op telefoon is er geen I-toets)
    const x = W / 2 + 70, y = H - 62;
    panel(ctx, x, y, 58, 52, keys.KeyI ? 0.85 : 0.6);
    ctx.fillStyle = '#8b5a2b';
    roundRect(ctx, x + 15, y + 14, 28, 26, 5); ctx.fill();
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 29, y + 15, 7, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#c9a227'; ctx.fillRect(x + 26, y + 22, 6, 5);
    ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Tas', x + 29, y + 50); ctx.textAlign = 'left';
  }

  // Besturing (alleen op computer)
  if (!touch.enabled) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('A/D lopen · W/Spatie springen · S omlaag · J/klik aanvallen', W - 12, H - 26);
  ctx.fillText('E gebruiken · I inventaris · 1 eten · 2 drinken · K opslaan', W - 12, H - 12);
  ctx.textAlign = 'left';
  }

  // Interactie-hint
  const hint = g.interactHint();
  if (hint) {
    ctx.font = 'bold 14px sans-serif';
    const tw = ctx.measureText(hint).width;
    const sx = p.x - g.camX + p.w / 2;
    panel(ctx, sx - tw / 2 - 8, p.y - 44, tw + 16, 24, 0.7);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(hint, sx, p.y - 27); ctx.textAlign = 'left';
  }

  // Meldingen
  ctx.font = 'bold 14px sans-serif';
  g.messages.forEach((m, i) => {
    const y = (touch.enabled ? H - 235 : H - 80) - (g.messages.length - 1 - i) * 20;
    ctx.globalAlpha = Math.min(1, m.t);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(m.text, 15, y + 1);
    ctx.fillStyle = m.color;
    ctx.fillText(m.text, 14, y);
  });
  ctx.globalAlpha = 1;
}

// ---- Inventaris ----
const INV = { x: W / 2 - 240, y: 80, w: 480, h: 360, cols: 5, size: 52, gap: 6 };
INV.sx = INV.x + 160; INV.sy = INV.y + 64;
INV.weapon = { x: INV.x + 30, y: INV.y + 80, w: 60, h: 60 };
INV.armor  = { x: INV.x + 30, y: INV.y + 170, w: 60, h: 60 };

function slotRect(i) {
  const c = i % INV.cols, r = Math.floor(i / INV.cols);
  return { x: INV.sx + c * (INV.size + INV.gap), y: INV.sy + r * (INV.size + INV.gap), w: INV.size, h: INV.size };
}
function inRect(m, r) { return m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h; }

function inventoryClick(g) {
  const p = g.player;
  for (let i = 0; i < p.inv.slots.length; i++) {
    if (inRect(mouse, slotRect(i)) && p.inv.slots[i]) {
      // Op telefoon: eerste tik toont info, tweede tik gebruikt het item
      if (touch.enabled && g.invSelected !== i) { g.invSelected = i; return; }
      g.useSlot(i); g.invSelected = -1; return;
    }
  }
  if (!inRect(mouse, INV)) { g.invOpen = false; g.invSelected = -1; return; } // buiten het venster = sluiten
  if (inRect(mouse, INV.armor) && p.armor) {
    if (p.inv.add(p.armor, 1) === 0) { g.msg(ITEMS[p.armor].name + ' uitgedaan'); p.armor = null; }
    else g.msg('Inventaris vol!', '#ff8a7a');
  }
}

function drawInventory(ctx, g) {
  const p = g.player;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, INV.x, INV.y, INV.w, INV.h, 0.92);
  ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 20px serif';
  ctx.fillText('Inventaris', INV.x + 20, INV.y + 34);
  ctx.font = '12px sans-serif'; ctx.fillStyle = '#bbb';
  ctx.fillText(touch.enabled ? 'Tik = info · nog eens = gebruiken · ernaast = sluiten'
                             : 'Klik op een item om te eten, drinken of uit te rusten. I = sluiten', INV.x + 140, INV.y + 34);

  let hover = null;

  // Uitrusting
  ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Wapen', INV.weapon.x, INV.weapon.y - 6);
  ctx.fillText('Harnas', INV.armor.x, INV.armor.y - 6);
  for (const [r, id] of [[INV.weapon, p.weapon], [INV.armor, p.armor]]) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = '#c9a227'; ctx.strokeRect(r.x, r.y, r.w, r.h);
    if (id) { drawItemIcon(ctx, id, r.x + 8, r.y + 8, 44); if (inRect(mouse, r)) hover = { id, r, equipped: true }; }
  }
  ctx.fillStyle = '#ddd'; ctx.font = '12px sans-serif';
  ctx.fillText('Schade: ' + p.dmg, INV.x + 20, INV.y + 262);
  ctx.fillText('Verdediging: ' + p.def, INV.x + 20, INV.y + 280);
  ctx.fillText('Level: ' + p.level, INV.x + 20, INV.y + 298);
  ctx.fillText('Verslagen: ' + g.kills, INV.x + 20, INV.y + 316);

  // Slots
  p.inv.slots.forEach((s, i) => {
    const r = slotRect(i);
    const hov = inRect(mouse, r);
    ctx.fillStyle = hov ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = 'rgba(201,162,39,0.5)'; ctx.strokeRect(r.x, r.y, r.w, r.h);
    if (touch.enabled && g.invSelected === i) { ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.lineWidth = 1.5; }
    if (s) {
      drawItemIcon(ctx, s.id, r.x + 8, r.y + 8, 36);
      if (s.n > 1) {
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(s.n, r.x + r.w - 4, r.y + r.h - 4); ctx.textAlign = 'left';
      }
      if (hov) hover = { id: s.id, r };
    }
  });

  if (hover) drawTooltip(ctx, g, hover);
}

function drawTooltip(ctx, g, h) {
  const it = ITEMS[h.id], p = g.player;
  const lines = [[it.name, '#f3e3b5', 'bold 14px sans-serif']];
  if (it.type === 'weapon') {
    lines.push(['Schade ' + it.dmg, '#fff']);
    if (!h.equipped) {
      const diff = it.dmg - ITEMS[p.weapon].dmg;
      lines.push([(diff >= 0 ? '+' : '') + diff + ' t.o.v. huidig', diff >= 0 ? '#6fdc6f' : '#ff8a7a']);
    }
  } else if (it.type === 'armor') {
    lines.push(['Verdediging ' + it.def, '#fff']);
    if (!h.equipped) {
      const diff = it.def - p.def;
      lines.push([(diff >= 0 ? '+' : '') + diff + ' t.o.v. huidig', diff >= 0 ? '#6fdc6f' : '#ff8a7a']);
    }
  }
  if (it.desc) lines.push([it.desc, '#bbb']);
  if (h.equipped) lines.push(['(uitgerust)', '#c9a227']);

  ctx.font = '12px sans-serif';
  const w = Math.max(...lines.map(l => { ctx.font = l[2] || '12px sans-serif'; return ctx.measureText(l[0]).width; })) + 20;
  const hh = lines.length * 18 + 10;
  let x = h.r.x + h.r.w + 6, y = h.r.y;
  if (x + w > W) x = h.r.x - w - 6;
  panel(ctx, x, y, w, hh, 0.95);
  lines.forEach((l, i) => {
    ctx.font = l[2] || '12px sans-serif'; ctx.fillStyle = l[1];
    ctx.fillText(l[0], x + 10, y + 20 + i * 18);
  });
}
