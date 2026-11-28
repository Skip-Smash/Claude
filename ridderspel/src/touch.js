// ===== Telefoon-/tabletbediening (aanraakknoppen op het scherm) =====
// Wordt automatisch actief zodra je het scherm aanraakt.
// De knoppen zetten dezelfde toetsen aan als het toetsenbord, dus de spellogica hoeft niets te weten van touch.

const touch = { enabled: false, held: {}, touches: new Map() };

const MOVE_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowDown'];

const TOUCH_BTNS = [
  { x: 85,  y: 455, r: 50, key: 'ArrowLeft',  label: '◀' },
  { x: 205, y: 455, r: 50, key: 'ArrowRight', label: '▶' },
  { x: 145, y: 362, r: 30, key: 'ArrowDown',  label: '▼' },
  { x: 770, y: 468, r: 54, key: 'KeyJ',       icon: 'weapon' },
  { x: 885, y: 400, r: 50, key: 'Space',      label: '▲' },
  { x: 790, y: 352, r: 34, key: 'KeyE',       label: 'E' },
  // Sneltoetsbalk onderin (zelfde plek als in ui.js) + inventaris-knop
  { rect: { x: W / 2 - 62,  y: H - 62, w: 58, h: 52 }, key: 'Digit1' },
  { rect: { x: W / 2 + 4,   y: H - 62, w: 58, h: 52 }, key: 'Digit2' },
  { rect: { x: W / 2 + 70,  y: H - 62, w: 58, h: 52 }, key: 'KeyI' },
  { rect: { x: W - 104,     y: 100,    w: 92, h: 30 }, key: 'KeyK', label: 'Opslaan' },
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
    } else if (Math.hypot(pt.x - b.x, pt.y - b.y) <= b.r * 1.25) return b;
  }
  return null;
}

function gameControlsActive() {
  return state === 'play' && game && !game.invOpen;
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
      // Menu's en inventaris: een tik werkt als een muisklik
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
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 64px sans-serif';
  ctx.fillText('↻', W / 2, H / 2 - 30);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('Draai je telefoon', W / 2, H / 2 + 50);
  ctx.textAlign = 'left';
}

function drawTouchControls(ctx, g) {
  if (!touch.enabled || g.invOpen) return;
  const nearSomething = !!g.interactHint();
  for (const b of TOUCH_BTNS) {
    if (b.rect) {
      if (b.key === 'KeyK') {
        const r = b.rect;
        panel(ctx, r.x, r.y, r.w, r.h, keys.KeyK ? 0.85 : 0.5);
        ctx.fillStyle = '#f3e3b5'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(b.label, r.x + r.w / 2, r.y + 20); ctx.textAlign = 'left';
      }
      continue; // sneltoetsbalk tekent ui.js al
    }
    const down = keys[b.key];
    const glow = b.key === 'KeyE' && nearSomething;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = down ? 'rgba(255,255,255,0.35)' : glow ? 'rgba(201,162,39,0.45)' : 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = glow ? 'rgba(255,220,120,0.95)' : 'rgba(255,255,255,0.45)';
    ctx.stroke();
    if (b.icon === 'weapon') {
      drawItemIcon(ctx, g.player.weapon, b.x - 22, b.y - 22, 44);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold ' + Math.round(b.r * 0.8) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x, b.y + 1);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
  }
}
