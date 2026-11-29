// ===== Speler & wezens =====

const GRAVITY = 1800;
const JUMP_V = -680;
const PLAYER_SPEED = 230;

class Player {
  constructor() {
    this.w = 28; this.h = 56;
    this.x = 150; this.y = GROUND_Y - this.h;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.onGround = true;
    this.maxHp = 100; this.hp = 100;
    this.level = 1; this.xp = 0;
    this.gold = 0;
    this.weapon = 'zwaard_hout';
    this.armor = null;
    this.shield = 'schild_hout';
    this.boots = null;
    this.jumpsUsed = 0;
    this.inv = new Inventory(20);
    this.inv.add('vlees', 2);
    this.inv.add('appel', 2);
    this.buffs = { kracht: 0 };
    this.attackT = 0; this.attackCd = 0; this.swingId = 0;
    this.blocking = false;
    this.invuln = 0;
    this.kbT = 0; this.kbVx = 0;
    this.walkAnim = 0;
    this.dead = false;
  }
  get dmg() {
    const base = ITEMS[this.weapon].dmg + (this.level - 1) * 2;
    return Math.round(base * (this.buffs.kracht > 0 ? 1.5 : 1));
  }
  get def() {
    return (this.armor ? ITEMS[this.armor].def : 0) + (this.shield ? ITEMS[this.shield].def : 0);
  }
  get block() { return this.shield ? ITEMS[this.shield].block : 0; }
  get maxJumps() { return this.boots ? ITEMS[this.boots].jumps : 1; }
  get speed() { return PLAYER_SPEED * (this.boots ? ITEMS[this.boots].speed : 1); }
  xpNeeded() { return 40 + this.level * 30; }

  attackBox() {
    const w = 60, h = 48;
    return { x: this.facing > 0 ? this.x + this.w - 4 : this.x - w + 4, y: this.y + 2, w, h };
  }

  update(dt, world) {
    let dir = 0;
    if (keys.KeyA || keys.ArrowLeft) dir -= 1;
    if (keys.KeyD || keys.ArrowRight) dir += 1;

    this.blocking = !!(keys.KeyL || mouse.right) && !!this.shield && this.onGround && this.attackT <= 0 && this.kbT <= 0;

    if (this.kbT > 0) {
      this.kbT -= dt;
      this.vx = this.kbVx;
    } else if (this.blocking) {
      this.vx = 0;
      if (dir) this.facing = dir; // je kunt wel draaien achter je schild
    } else {
      this.vx = dir * this.speed;
      if (dir) this.facing = dir;
      if (pressed.KeyW || pressed.ArrowUp || pressed.Space) {
        if (this.onGround) { this.vy = JUMP_V; this.onGround = false; this.jumpsUsed = 1; }
        else if (this.jumpsUsed < this.maxJumps) {
          // dubbele (of driedubbele) sprong in de lucht
          this.vy = JUMP_V; this.jumpsUsed = Math.max(2, this.jumpsUsed + 1);
          this.airJump = true;
        }
      }
    }
    if (this.onGround && Math.abs(this.vx) > 10) this.walkAnim += dt * 12;

    this.vy += GRAVITY * dt;
    let nx = Math.max(0, Math.min(WORLD_W - this.w, this.x + this.vx * dt));
    // tegen een hogere trede aan lopen: tegenhouden
    if (world.groundUnder(nx, nx + this.w) < this.y + this.h - 4) nx = this.x;
    this.x = nx;

    const prevBottom = this.y + this.h;
    this.y += this.vy * dt;
    const wasGround = this.onGround;
    this.onGround = false;
    const gy = world.groundUnder(this.x, this.x + this.w);
    if (this.y + this.h >= gy) {
      this.y = gy - this.h; this.vy = 0; this.onGround = true;
    } else if (this.vy >= 0 && !(keys.KeyS || keys.ArrowDown)) {
      for (const p of world.platforms) {
        if (this.x + this.w > p.x && this.x < p.x + p.w &&
            prevBottom <= p.y + 1 && this.y + this.h >= p.y) {
          this.y = p.y - this.h; this.vy = 0; this.onGround = true;
          break;
        }
      }
    }
    if (this.onGround) this.jumpsUsed = 0;
    else if (wasGround && this.jumpsUsed === 0) this.jumpsUsed = 1; // van een rand gelopen telt als eerste sprong

    this.attackCd -= dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.buffs.kracht = Math.max(0, this.buffs.kracht - dt);
  }
}

const CREATURES = {
  wolf:   { name: 'Wolf',   hp: 26, dmg: 6,  speed: 135, w: 46, h: 28, xp: 10, aggro: 300, hop: 70, gold: [1, 2], drops: [['vlees', 1, 1.0]] },
  zwijn:  { name: 'Zwijn',  hp: 50, dmg: 10, speed: 75,  w: 52, h: 32, xp: 18, aggro: 260, hop: 45, charge: 290, gold: [2, 4], drops: [['vlees', 2, 1.0]] },
  skelet: { name: 'Skelet', hp: 70, dmg: 14, speed: 70,  w: 26, h: 52, xp: 30, aggro: 420, hop: 70, gold: [3, 7], drops: [['gear', 1, 0.25], ['drank_genezing', 1, 0.1]] },
};
// Reuzen: twee keer zo groot, veel sterker, en de enige kans op legendarische uitrusting
const GIANT = { size: 2, hp: 6, dmg: 1.8, speed: 0.85, xp: 5, gold: 5, legendaryChance: 0.4 };

class Creature {
  constructor(type, x, diff, world, giant = false) {
    const d = CREATURES[type];
    this.type = type; this.def = d; this.giant = giant;
    const k = giant ? GIANT.size : 1;
    this.w = d.w * k; this.h = d.h * k;
    this.x = x; this.y = world.groundUnder(x, x + this.w) - this.h;
    this.vy = 0; this.onGround = true;
    this.speed = d.speed * (giant ? GIANT.speed : 1);
    this.hop = d.hop * k;
    this.maxHp = Math.round(d.hp * diff * (giant ? GIANT.hp : 1)); this.hp = this.maxHp;
    this.dmg = Math.round(d.dmg * diff * (giant ? GIANT.dmg : 1));
    this.home = x;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.lastDir = this.dir;
    this.state = 'patrol'; this.timer = 1;
    this.chargeCd = 0;
    this.stun = 0;
    this.hurt = 0; this.attackCd = 0;
    this.kbT = 0; this.kbVx = 0;
    this.lastSwing = -1;
    this.anim = Math.random() * 10;
    this.dead = false;
  }

  // Probeer te lopen; geeft false terug als er een te hoge trede in de weg zit
  tryMove(dx, world, chasing) {
    const nx = Math.max(0, Math.min(WORLD_W - this.w, this.x + dx));
    const gy = world.groundUnder(nx, nx + this.w);
    const feet = this.y + this.h;
    if (gy < feet - 4) {
      if (chasing && this.onGround && feet - gy <= this.hop) { this.vy = -Math.sqrt(2 * GRAVITY * (feet - gy + 12)); this.onGround = false; }
      return false;
    }
    this.x = nx;
    return true;
  }

  update(dt, player, world) {
    this.hurt = Math.max(0, this.hurt - dt);
    this.attackCd -= dt;
    this.chargeCd -= dt;
    // zwaartekracht
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    const gy = world.groundUnder(this.x, this.x + this.w);
    this.onGround = false;
    if (this.y + this.h >= gy) { this.y = gy - this.h; this.vy = 0; this.onGround = true; }
    if (this.stun > 0) { this.stun -= dt; return; }

    if (this.kbT > 0) {
      this.kbT -= dt;
      this.tryMove(this.kbVx * dt, world, false);
      this.kbVx *= 0.9;
    } else {
      const dx = (player.x + player.w / 2) - (this.x + this.w / 2);
      const dist = Math.abs(dx);
      const dy = Math.abs((player.y + player.h) - (this.y + this.h));
      let moving = 0;

      if (this.state === 'charge') {
        const ok = this.tryMove(this.chargeDir * this.def.charge * (this.giant ? GIANT.speed : 1) * dt, world, false);
        moving = 1.5;
        this.timer -= dt;
        if (this.timer <= 0 || !ok) { this.state = 'chase'; this.chargeCd = 2.2; }
      } else if (!player.dead && dist < this.def.aggro * (this.giant ? 1.4 : 1) && dy < 260) {
        this.state = 'chase';
        this.dir = Math.sign(dx) || 1;
        if (this.def.charge && this.chargeCd <= 0 && dist < 240 && dist > 60) {
          this.state = 'charge'; this.timer = 0.8; this.chargeDir = this.dir;
        } else if (dist > 14) {
          this.tryMove(this.dir * this.speed * dt, world, true);
          moving = 1;
        }
      } else {
        this.state = 'patrol';
        this.timer -= dt;
        if (this.timer <= 0) {
          this.dir = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1);
          this.timer = 1 + Math.random() * 2;
        }
        if (Math.abs(this.x - this.home) > 220) this.dir = Math.sign(this.home - this.x);
        if (!this.tryMove(this.dir * this.speed * 0.4 * dt, world, false)) this.dir = -this.dir;
        moving = this.dir !== 0 ? 0.6 : 0;
      }
      if (this.dir) this.lastDir = this.dir;
      this.anim += dt * 10 * moving;
    }
  }

  get facing() { return this.state === 'charge' ? this.chargeDir : this.lastDir; }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
