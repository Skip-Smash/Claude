// ===== Telefoon-/tabletbediening (aanraakknoppen op het scherm) =====
// Wordt automatisch actief zodra je het scherm aanraakt.
// De knoppen zetten dezelfde 'toetsen' aan als het toetsenbord, dus de spellogica hoeft niets te weten van touch.

const touch = { enabled: false, held: {}, touches: new Map() };

const MOVE_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowDown'];

const TOUCH_BTNS = [
  { x: 85,  y: 455, r: 50, key: 'ArrowLeft',  label: 'L' },
  { x: 205, y: 455, r: 50, key: 'ArrowRight', label: 'R' },
  { x: 145, y: 362, r: 30, key: 'ArrowDown',  label: 'D' },
  { x: 775, y: 468, r: 52, key: 'KeyJ',       icon: 'weapon' },
  { x: 885, y: 395, r: 48, key: 'Space',      label: 'U' },
  { x: 800, y: 352, r: 34, key: 'KeyE',       label: 'E' },
  { x: 666, y: 482, r: 38, key: 'KeyL',       icon: 'shield' },
  // Vakjes en knoppen die ui.js al tekent: alleen het aanraakgebied staat hier
  { rect: hotbarRect(0), key: 'Digit1' },
  { rect: hotbarRect(1), key: 'Digit2' },
  { rect: hotbarRect(2), key: 'Digit3' },
  { rect: hotbarRect(3), key: 'KeyI' },
  { rect: MENU_BTN, key: 'Menu' },
  { rect: SAVE_BTN, key: 'KeyK' },
];

function canvasPoint(t) {
  const r = canvas.getBoundingClientRect();
  return { x: (t.clientX - r.left) * (W / r.width), y: (t.clientY - r.top) * (H / r.height) };
}

function btnAt(pt) {
  for (const b of TOUCH_BTNS) {
    if (b.rect) {
      const r = b.rect;
      if (pt.x >= r.x - 6 && pt.x <= r.x + r.w + 6 && pt.y >= r.y - 6 && pt.y <= r.y + r.h + 6) return b;
    }
  }
  let best = null, bd = Infinity;
  for (const b of TOUCH_BTNS) {
    if (b.rect) continue;
    const d = Math.hypot(pt.x - b.x, pt.y - b.y);
    if (d <= b.r * 1.2 && d < bd) { best = b; bd = d; }
  }
  return best;
}

function gameControlsActive() {
  return state === 'play' && game && !game.invOpen && !game.shopOpen && !confirmBox;
}

// Zet de toetsen aan/uit op basis van welke knoppen nu worden aangeraakt
function syncTouchKeys() {
  const now = {};
  for (const b of touch.touches.values()) if (b) now[b.key] = true;
  for (const b of TOUCH_BTNS) {
    const k = b.key, was = !!touch.held[k], is = !!now[k];
    if (is && !was) { if (!keys[k]) pressed[k] = true; keys[k] = true; }
    if (!is && was) keys[k] = false;
  }
  touch.held = now;
}

function onTouchStart(e) {
  e.preventDefault();
  touch.enabled = true;
  for (const t of e.changedTouches) {
    const pt = canvasPoint(t);
    if (gameControlsActive()) {
      touch.touches.set(t.identifier, btnAt(pt));
    } else {
      // Menu's, inventaris en winkel: een tik werkt als een muisklik
      mouse.x = pt.x; mouse.y = pt.y; mouse.clicked = true;
      touch.touches.set(t.identifier, null);
    }
  }
  syncTouchKeys();
}

function onTouchMove(e) {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (!touch.touches.has(t.identifier)) continue;
    const cur = touch.touches.get(t.identifier);
    // Alleen bij de looppijlen mag je met je duim van knop naar knop schuiven
    if (cur && MOVE_KEYS.includes(cur.key)) {
      const b = btnAt(canvasPoint(t));
      touch.touches.set(t.identifier, b && MOVE_KEYS.includes(b.key) ? b : null);
    }
  }
  syncTouchKeys();
}

function onTouchEnd(e) {
  e.preventDefault();
  for (const t of e.changedTouches) touch.touches.delete(t.identifier);
  syncTouchKeys();
  tryFullscreen();
}

// Volledig scherm + liggend (werkt op Android; iPhone-Safari ondersteunt dit niet)
let fullscreenTried = false;
function tryFullscreen() {
  if (fullscreenTried) return;
  fullscreenTried = true;
  const el = document.documentElement;
  if (!el.requestFullscreen) return;
  el.requestFullscreen()
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
    .catch(() => {});
}

canvas.addEventListener('touchstart', onTouchStart, { passive: false });
canvas.addEventListener('touchmove', onTouchMove, { passive: false });
canvas.addEventListener('touchend', onTouchEnd, { passive: false });
canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });

function isPortrait() {
  return touch.enabled && innerHeight > innerWidth;
}

function drawRotateHint() {
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
  drawKnight(ctx, heroKnight, W / 2 - 14, 300 - 56, PX * 2);
  text(ctx, 'Draai je telefoon', W / 2, 380, 48, COL.parchment, 'center', 700);
  text(ctx, 'Dit spel speel je liggend', W / 2, 430, 24, '#bbb', 'center', 500);
}

// Pijltje in pixels (dir: -1 links, 1 rechts, 2 omhoog, 3 omlaag)
function pixelArrow(ctx, cx, cy, dir, s) {
  for (let i = 0; i < 5; i++) {
    const len = (5 - i) * 2 - 1;
    for (let j = 0; j < len; j++) {
      const a = i - 2, b = j - (len - 1) / 2;
      let x, y;
      // a = -2 is de brede kant, a = 2 de punt
      if (dir === -1) { x = -a; y = b; } else if (dir === 1) { x = a; y = b; }
      else if (dir === 2) { x = b; y = -a; } else { x = b; y = a; }
      ctx.fillRect(Math.round(cx + x * s - s / 2), Math.round(cy + y * s - s / 2), s, s);
    }
  }
}

function drawTouchControls(ctx, g) {
  if (!touch.enabled || g.invOpen || g.shopOpen) return;
  const near = !!g.interactHint();
  for (const b of TOUCH_BTNS) {
    if (b.rect) continue;
    const down = keys[b.key];
    const glow = b.key === 'KeyE' && near;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = down ? 'rgba(255,255,255,0.35)' : glow ? 'rgba(232,189,58,0.45)' : 'rgba(10,8,6,0.35)';
    ctx.fill();
    ctx.lineWidth = PX;
    ctx.strokeStyle = glow ? 'rgba(255,220,120,0.95)' : 'rgba(232,189,58,0.6)';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    if (b.icon === 'weapon') drawItemIcon(ctx, g.player.weapon, b.x - 24, b.y - 24, 48);
    else if (b.icon === 'shield') { if (g.player.shield) drawItemIcon(ctx, g.player.shield, b.x - 16, b.y - 16, 32); }
    else if (b.label === 'L') pixelArrow(ctx, b.x, b.y, -1, 6);
    else if (b.label === 'R') pixelArrow(ctx, b.x, b.y, 1, 6);
    else if (b.label === 'U') pixelArrow(ctx, b.x, b.y, 2, 6);
    else if (b.label === 'D') pixelArrow(ctx, b.x, b.y, 3, 4);
    else text(ctx, b.label, b.x, b.y + 10, 28, COL.white, 'center', 700, false);
  }
}
