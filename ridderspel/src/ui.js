// ===== HUD, knoppen, inventaris, winkel en bevestigingsvenster =====

function inRect(m, r) { return m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h; }

function wrapText(ctx, str, maxW) {
  const words = str.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
    else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// Knop in pixel-stijl. Geeft true terug als er deze frame op geklikt/getikt is.
function button(ctx, r, label, opts = {}) {
  const hover = !touch.enabled && inRect(mouse, r);
  const active = opts.selected || hover;
  const dis = opts.disabled;
  const x = Math.round(r.x), y = Math.round(r.y);
  pxRect(ctx, x, y, r.w, r.h, '#0c0a08');
  pxRect(ctx, x + PX, y + PX, r.w - 2 * PX, r.h - 2 * PX, dis ? '#4a4540' : active ? '#e8bd3a' : '#8a6414');
  pxRect(ctx, x + 2 * PX, y + 2 * PX, r.w - 4 * PX, r.h - 4 * PX, dis ? '#2e2a26' : active ? '#5a4220' : (opts.danger ? '#4a1e18' : '#3a2c1c'));
  pxRect(ctx, x + 2 * PX, y + 2 * PX, r.w - 4 * PX, PX, 'rgba(255,255,255,0.12)');
  const size = opts.size || 18;
  text(ctx, label, x + r.w / 2, y + r.h / 2 + size * 0.36, size, dis ? '#8a8580' : opts.danger ? '#ff9a8a' : active ? '#fff2b8' : COL.parchment, 'center', 600);
  if (opts.sub) text(ctx, opts.sub, x + r.w / 2, y + r.h - 9, 12, dis ? '#777' : '#cdb98a', 'center', 400, false);
  return !dis && mouse.clicked && inRect(mouse, r);
}

function iconBtn(ctx, r, drawIcon, selected) {
  pxRect(ctx, r.x, r.y, r.w, r.h, '#0c0a08');
  pxRect(ctx, r.x + PX, r.y + PX, r.w - 2 * PX, r.h - 2 * PX, selected ? '#e8bd3a' : '#8a6414');
  pxRect(ctx, r.x + 2 * PX, r.y + 2 * PX, r.w - 4 * PX, r.h - 4 * PX, selected ? '#4a3a22' : '#241e19');
  drawIcon();
  return mouse.clicked && inRect(mouse, r);
}

function timeLabel(t) {
  if (t < 0.25) return 'Ochtend';
  if (t < 0.5) return 'Middag';
  if (t < NIGHT_START) return 'Avond';
  return 'Nacht';
}

const MENU_BTN = { x: W - 104, y: 10, w: 94, h: 36 };
const SAVE_BTN = { x: W - 104, y: 52, w: 94, h: 30 };
const HOTBAR = ['vlees', 'water', 'drank_genezing'];
function hotbarRect(i) { return { x: W / 2 - 128 + i * 66, y: H - 62, w: 58, h: 52 }; }

function drawHUD(ctx, g) {
  const p = g.player;
  pixelPanel(ctx, 9, 9, 318, 162, 0.85);
  text(ctx, 'HP', 22, 36, 15, COL.parchment, 'left', 700);
  bar(ctx, 54, 21, 258, 18, p.hp / p.maxHp, p.hp / p.maxHp > 0.3 ? '#3fae49' : '#d9433a', Math.ceil(p.hp) + ' / ' + p.maxHp);
  text(ctx, 'Lv' + p.level, 18, 58, 13, COL.parchment, 'left', 700);
  bar(ctx, 54, 45, 258, 15, p.xp / p.xpNeeded(), '#d9b23a', p.xp + ' / ' + p.xpNeeded() + ' XP');

  text(ctx, 'Dag ' + g.day + ' · ' + timeLabel(g.time), 22, 84, 16, COL.white, 'left', 600);
  bar(ctx, 192, 72, 120, 12, g.time, g.isNight ? '#4a5aa8' : '#f0c040');

  const meatOk = g.eaten >= MEAT_PER_DAY, waterOk = g.drunk >= WATER_PER_DAY;
  drawItemIcon(ctx, 'vlees', 18, 92, 32);
  text(ctx, g.eaten + '/' + MEAT_PER_DAY + ' gegeten', 52, 114, 16, meatOk ? COL.green : COL.red, 'left', 600);
  drawItemIcon(ctx, 'water', 170, 92, 32);
  text(ctx, g.drunk + '/' + WATER_PER_DAY + ' gedronken', 204, 114, 16, waterOk ? COL.green : COL.red, 'left', 600);

  drawItemIcon(ctx, 'goud', 18, 128, 32);
  text(ctx, p.gold + ' goud', 52, 150, 16, COL.gold, 'left', 600);
  if (p.buffs.kracht > 0) {
    drawItemIcon(ctx, 'drank_kracht', 170, 128, 32);
    text(ctx, 'Kracht ' + Math.ceil(p.buffs.kracht) + 's', 204, 150, 16, '#ffb04a', 'left', 600);
  }

  // Uitrusting
  pixelPanel(ctx, W - 318, 9, 206, 78, 0.85);
  drawItemIcon(ctx, p.weapon, W - 306, 22, 32);
  text(ctx, ITEMS[p.weapon].name, W - 268, 34, 14, ITEMS[p.weapon].rainbow ? 'rainbow' : COL.white, 'left', 600);
  text(ctx, 'Schade ' + p.dmg, W - 268, 52, 13, COL.parchment);
  text(ctx, (p.maxJumps > 1 ? 'Verd. ' : 'Verdediging ') + p.def + (p.maxJumps > 1 ? ' · ' + p.maxJumps + 'x springen' : ''), W - 268, 70, 13, COL.parchment);

  // Menu-knop
  if (button(ctx, MENU_BTN, 'MENU', { size: 16 })) { mouse.clicked = false; g.toMenu(); return; }
  if (touch.enabled) button(ctx, SAVE_BTN, 'Opslaan', { size: 14 });
  if (g.savedFlash > 0) {
    ctx.globalAlpha = Math.min(1, g.savedFlash);
    text(ctx, 'Opgeslagen', W - 14, touch.enabled ? 102 : 70, 14, COL.green, 'right', 600);
    ctx.globalAlpha = 1;
  }

  // Sneltoetsbalk + tas
  HOTBAR.forEach((id, i) => {
    const r = hotbarRect(i);
    pixelPanel(ctx, r.x, r.y, r.w, r.h, 0.85);
    drawItemIcon(ctx, id, r.x + 13, r.y + 8, 32);
    text(ctx, String(i + 1), r.x + 8, r.y + 18, 12, COL.parchment, 'left', 700);
    text(ctx, 'x' + p.inv.count(id), r.x + r.w - 7, r.y + r.h - 7, 12, COL.white, 'right', 700);
  });
  const tr = hotbarRect(3);
  pixelPanel(ctx, tr.x, tr.y, tr.w, tr.h, 0.85);
  drawSprite(ctx, BAG, BAG_PAL, tr.x + 13, tr.y + 6, 2);
  text(ctx, touch.enabled ? 'Tas' : 'I', tr.x + tr.w / 2, tr.y + tr.h - 6, 12, COL.parchment, 'center', 700);

  // Korte uitleg van de besturing aan het begin (verdwijnt vanzelf; alles staat ook bij Regels)
  if (!touch.enabled && g.hintT > 0) {
    ctx.globalAlpha = Math.min(1, g.hintT);
    pixelPanel(ctx, W / 2 - 330, 182, 660, 74, 0.9);
    text(ctx, 'A/D lopen · W/Spatie springen · S omlaag · J/klik slaan · L/rechtsklik blokkeren', W / 2, 212, 14, COL.white, 'center');
    text(ctx, 'E gebruiken · I tas · 1 eten · 2 drinken · 3 genezen · K opslaan · Esc menu', W / 2, 236, 14, COL.white, 'center');
    ctx.globalAlpha = 1;
  }

  // Interactie-hint boven de ridder
  const hint = g.interactHint();
  if (hint) {
    ctx.font = font(15, 600);
    const tw = ctx.measureText(hint).width;
    const sx = p.x - g.camX + p.w / 2;
    pixelPanel(ctx, sx - tw / 2 - 12, p.y - 50, tw + 24, 30, 0.9);
    text(ctx, hint, sx, p.y - 30, 15, COL.white, 'center', 600);
  }

  // Meldingen
  g.messages.forEach((m, i) => {
    const y = (touch.enabled ? H - 235 : H - 80) - (g.messages.length - 1 - i) * 21;
    ctx.globalAlpha = Math.min(1, m.t);
    text(ctx, m.text, 14, y, 15, m.color, 'left', 600);
  });
  ctx.globalAlpha = 1;
}

const BAG = [
  '....kkkkk.....',
  '...k.....k....',
  '..k.......k...',
  '.kkkkkkkkkkk..',
  'kBBBBBBBBBBBk.',
  'kBbbbbbbbbbBk.',
  'kBBBBkgkBBBBk.',
  'kBBBBkkkBBBBk.',
  'kBBBBBBBBBBBk.',
  'kbBBBBBBBBBbk.',
  '.kkkkkkkkkkk..',
];
const BAG_PAL = { B: '#9a6a3a', b: '#6e4a26', g: '#e8bd3a' };

// ===== Inventaris =====
const INV = { x: 180, y: 46, w: 600, h: 440 };
INV.sx = INV.x + 186; INV.sy = INV.y + 72; INV.size = 54; INV.gap = 6; INV.cols = 5;
const EQUIP_SLOTS = [
  { key: 'weapon', label: 'Wapen',  r: { x: INV.x + 30,  y: INV.y + 84,  w: 60, h: 60 } },
  { key: 'boots',  label: 'Laarzen', r: { x: INV.x + 104, y: INV.y + 84,  w: 60, h: 60 } },
  { key: 'armor',  label: 'Harnas', r: { x: INV.x + 30,  y: INV.y + 168, w: 60, h: 60 } },
  { key: 'shield', label: 'Schild', r: { x: INV.x + 104, y: INV.y + 168, w: 60, h: 60 } },
];
const INV_CLOSE = { x: INV.x + INV.w - 46, y: INV.y + 12, w: 34, h: 32 };

function slotRect(i) {
  const c = i % INV.cols, r = Math.floor(i / INV.cols);
  return { x: INV.sx + c * (INV.size + INV.gap), y: INV.sy + r * (INV.size + INV.gap), w: INV.size, h: INV.size };
}

function useLabel(it) {
  if (it.type === 'food') return 'Eet op';
  if (it.type === 'drink' || it.type === 'potion') return 'Drink op';
  return 'Draag';
}

function drawInventory(ctx, g) {
  const p = g.player;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  pixelPanel(ctx, INV.x, INV.y, INV.w, INV.h, 0.97);
  text(ctx, 'Inventaris', INV.x + 24, INV.y + 40, 26, COL.gold, 'left', 700);
  drawItemIcon(ctx, 'goud', INV.x + 230, INV.y + 16, 32);
  text(ctx, p.gold + ' goud', INV.x + 266, INV.y + 38, 17, COL.gold, 'left', 600);
  let handled = false;
  if (button(ctx, INV_CLOSE, 'X', { size: 18 })) { g.closePanels(); return; }

  // Uitrustingsvakken
  for (const s of EQUIP_SLOTS) {
    text(ctx, s.label, s.r.x, s.r.y - 6, 13, COL.parchment, 'left', 600);
    const id = p[s.key];
    const sel = g.invSel && g.invSel.equip === s.key;
    if (iconBtn(ctx, s.r, () => { if (id) drawItemIcon(ctx, id, s.r.x + 6, s.r.y + 6, 48); }, sel)) {
      g.invSel = id ? { equip: s.key } : null; handled = true;
    }
  }
  const sy = INV.y + 262;
  text(ctx, 'Schade: ' + p.dmg, INV.x + 30, sy, 14, COL.white);
  text(ctx, 'Verdediging: ' + p.def, INV.x + 30, sy + 22, 14, COL.white);
  text(ctx, 'Blokkeren: ' + Math.round(p.block * 100) + '%', INV.x + 30, sy + 44, 14, COL.white);
  text(ctx, 'Level: ' + p.level, INV.x + 30, sy + 66, 14, COL.white);
  text(ctx, 'Verslagen: ' + g.kills, INV.x + 30, sy + 88, 14, COL.white);

  // Rugzakvakken
  p.inv.slots.forEach((s, i) => {
    const r = slotRect(i);
    const sel = g.invSel && g.invSel.slot === i;
    if (iconBtn(ctx, r, () => {
      if (!s) return;
      drawItemIcon(ctx, s.id, r.x + 11, r.y + 9, 32);
      if (s.n > 1) text(ctx, String(s.n), r.x + r.w - 6, r.y + r.h - 6, 13, COL.white, 'right', 700);
    }, sel)) { g.invSel = s ? { slot: i } : null; handled = true; }
  });

  // Details + knoppen van het gekozen item
  const box = { x: INV.sx, y: INV.y + 322, w: INV.x + INV.w - 24 - INV.sx, h: 104 };
  pxRect(ctx, box.x, box.y, box.w, box.h, 'rgba(0,0,0,0.35)');
  const sel = g.invSel;
  let id = null, slot = null;
  if (sel && sel.slot !== undefined && p.inv.slots[sel.slot]) { slot = p.inv.slots[sel.slot]; id = slot.id; }
  if (sel && sel.equip) id = p[sel.equip];
  if (!id) {
    g.invSel = null;
    text(ctx, touch.enabled ? 'Tik op een item voor info.' : 'Klik op een item voor info.', box.x + 12, box.y + 30, 14, '#bbb');
  } else {
    const it = ITEMS[id];
    drawItemIcon(ctx, id, box.x + 8, box.y + 10, 48);
    text(ctx, it.name, box.x + 66, box.y + 26, 17, nameColor(id), 'left', 700);
    let stat = '';
    if (it.type === 'weapon') stat = 'Schade ' + it.dmg + diffText(it.dmg, ITEMS[p.weapon].dmg, sel.equip);
    else if (it.type === 'armor') stat = 'Verdediging ' + it.def + diffText(it.def, p.armor ? ITEMS[p.armor].def : 0, sel.equip);
    else if (it.type === 'shield') stat = 'Verd. ' + it.def + ' · blokkeert ' + Math.round(it.block * 100) + '%' + diffText(it.def, p.shield ? ITEMS[p.shield].def : 0, sel.equip);
    else if (it.type === 'boots') stat = it.jumps + 'x springen' + (it.speed > 1 ? ' · ' + Math.round((it.speed - 1) * 100) + '% sneller' : '') + diffText(it.jumps, p.boots ? ITEMS[p.boots].jumps : 1, sel.equip);
    if (stat) text(ctx, stat, box.x + 66, box.y + 46, 13, COL.white);
    ctx.font = font(13);
    wrapText(ctx, it.desc, box.w - 200).slice(0, 2).forEach((l, i) => text(ctx, l, box.x + 66, box.y + (stat ? 66 : 48) + i * 17, 13, '#cfc6b0', 'left', 400, false));

    const b1 = { x: box.x + box.w - 122, y: box.y + 10, w: 112, h: 38 };
    const b2 = { x: box.x + box.w - 122, y: box.y + 56, w: 112, h: 38 };
    if (sel.equip) {
      if (sel.equip !== 'weapon' && button(ctx, b1, 'Uitdoen', { size: 16 })) {
        if (p.inv.add(id, 1) === 0) { p[sel.equip] = null; g.msg(it.name + ' uitgedaan'); g.invSel = null; }
        else g.msg('Rugzak vol!', COL.red);
        handled = true;
      }
    } else if (slot) {
      if (button(ctx, b1, useLabel(it), { size: 16 })) { g.useSlot(sel.slot); handled = true; }
      if (button(ctx, b2, 'Gooi weg', { size: 16, danger: true })) {
        p.inv.removeAt(sel.slot, 1);
        g.msg(it.name + ' weggegooid', '#bbb');
        handled = true;
      }
    }
  }

  if (mouse.clicked && !handled && !inRect(mouse, INV)) g.closePanels();
}

function diffText(v, cur, equipped) {
  if (equipped) return ' (aan)';
  const d = v - cur;
  return d === 0 ? ' (gelijk)' : (d > 0 ? ' (+' : ' (') + d + ')';
}

// ===== Winkel =====
const SHOP = { x: 150, y: 40, w: 660, h: 460 };
const SHOP_CLOSE = { x: SHOP.x + SHOP.w - 46, y: SHOP.y + 12, w: 34, h: 32 };
function shopCard(i) {
  return { x: SHOP.x + 24 + (i % 4) * 155, y: SHOP.y + 62 + Math.floor(i / 4) * 72, w: 147, h: 64 };
}

function drawShop(ctx, g) {
  const p = g.player, m = g.shopMerchant;
  const stock = SHOP_STOCK[m.tier];
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  pixelPanel(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 0.97);
  text(ctx, 'Handelaar', SHOP.x + 24, SHOP.y + 40, 26, COL.gold, 'left', 700);
  drawItemIcon(ctx, 'goud', SHOP.x + 220, SHOP.y + 16, 32);
  text(ctx, p.gold + ' goud', SHOP.x + 256, SHOP.y + 38, 17, COL.gold, 'left', 600);
  if (button(ctx, SHOP_CLOSE, 'X', { size: 18 })) { g.closePanels(); return; }
  let handled = false;

  stock.forEach((id, i) => {
    const r = shopCard(i), it = ITEMS[id];
    const sel = g.shopSel === id;
    if (iconBtn(ctx, r, () => {
      drawItemIcon(ctx, id, r.x + 10, r.y + 16, 32);
      text(ctx, it.name, r.x + 48, r.y + 26, 13, COL.white, 'left', 600);
      drawItemIcon(ctx, 'goud', r.x + 46, r.y + 32, 16);
      text(ctx, String(it.price), r.x + 64, r.y + 46, 14, p.gold >= it.price ? COL.gold : COL.red, 'left', 700);
    }, sel)) { g.shopSel = id; handled = true; }
  });

  const box = { x: SHOP.x + 24, y: SHOP.y + SHOP.h - 104, w: SHOP.w - 48, h: 86 };
  pxRect(ctx, box.x, box.y, box.w, box.h, 'rgba(0,0,0,0.35)');
  if (!g.shopSel) {
    text(ctx, touch.enabled ? 'Tik op iets om het te bekijken.' : 'Klik op iets om het te bekijken.', box.x + 12, box.y + 30, 14, '#bbb');
  } else {
    const id = g.shopSel, it = ITEMS[id];
    drawItemIcon(ctx, id, box.x + 10, box.y + 19, 48);
    text(ctx, it.name, box.x + 70, box.y + 28, 17, nameColor(id), 'left', 700);
    ctx.font = font(13);
    wrapText(ctx, it.desc, box.w - 240).slice(0, 2).forEach((l, i) => text(ctx, l, box.x + 70, box.y + 50 + i * 17, 13, '#cfc6b0', 'left', 400, false));
    const can = p.gold >= it.price, room = p.inv.hasRoomFor(id);
    const b = { x: box.x + box.w - 160, y: box.y + 14, w: 150, h: 56 };
    if (button(ctx, b, 'Koop', { size: 18, disabled: !can || !room, sub: !can ? 'te weinig goud' : !room ? 'rugzak vol' : it.price + ' goud' })) {
      p.gold -= it.price;
      p.inv.add(id, 1);
      g.msg('Gekocht: ' + it.name, COL.gold);
      handled = true;
    }
  }
  if (mouse.clicked && !handled && !inRect(mouse, SHOP)) g.closePanels();
}

// ===== Bevestigingsvenster (bijv. "Weet je het zeker?") =====
let confirmBox = null; // { text, yes, onYes }
function askConfirm(msg, yes, onYes) { confirmBox = { text: msg, yes, onYes, age: 0 }; }

function drawConfirm(ctx) {
  if (!confirmBox) return false;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
  const r = { x: W / 2 - 240, y: H / 2 - 100, w: 480, h: 200 };
  pixelPanel(ctx, r.x, r.y, r.w, r.h, 0.98);
  ctx.font = font(18, 600);
  wrapText(ctx, confirmBox.text, r.w - 60).forEach((l, i) => text(ctx, l, W / 2, r.y + 50 + i * 26, 18, COL.parchment, 'center', 600));
  const yes = { x: W / 2 - 170, y: r.y + r.h - 66, w: 160, h: 44 };
  const no = { x: W / 2 + 10, y: r.y + r.h - 66, w: 160, h: 44 };
  const keysOk = confirmBox.age++ > 0; // de toets die het venster opende telt niet mee
  if (button(ctx, yes, confirmBox.yes, { danger: true }) || (keysOk && pressed.Enter)) { const f = confirmBox.onYes; confirmBox = null; mouse.clicked = false; f(); }
  else if (button(ctx, no, 'Nee') || (keysOk && pressed.Escape)) { confirmBox = null; }
  mouse.clicked = false; // klikken gaan niet door naar het scherm eronder
  return true;
}
