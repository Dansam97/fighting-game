// Ember Clash — one fighter: physics, states and moves. One job: a fighter's
// own body and timing. Hit resolution lives in combat.js, drawing in render.js.
import { ARENA, FIGHTERS, GRAVITY, GROUND_Y, MOVES } from './config.js';

export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', ATTACK: 'attack',
  BLOCK: 'block', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(id, x, facing) {
    const def = FIGHTERS[id];
    this.def = def;
    this.id = id;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.health = def.health;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.move = null; // active move key
    this.moveTime = 0;
    this.moveHit = false; // whether this swing already landed
    this.blocking = false;
    this.roundsWon = 0;
    this.walkCycle = 0;
    this.onGround = true;
    this.flash = 0; // white flash frames after being hit
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get top() { return this.y - this.height; }
  get centerX() { return this.x; }
  get feetY() { return this.y; }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = this.def.health;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.move = null;
    this.moveTime = 0;
    this.moveHit = false;
    this.blocking = false;
    this.flash = 0;
    this.onGround = true;
  }

  busy() {
    return this.state === STATE.ATTACK || this.state === STATE.HIT || this.state === STATE.KO;
  }

  startMove(key) {
    const base = MOVES[key];
    this.move = key;
    this.moveTime = 0;
    this.moveHit = false;
    this.state = STATE.ATTACK;
    this.stateTime = 0;
    this.vx = 0;
    if (key === 'special') this.meter = Math.max(0, this.meter - base.cost);
  }

  // Current move's phase: 'startup' | 'active' | 'recovery' | null.
  movePhase() {
    if (!this.move) return null;
    const m = MOVES[this.move];
    const scale = this.move === 'light' || this.move === 'heavy' ? this.def.recoveryScale : 1;
    const startup = m.startup;
    const activeEnd = m.startup + m.active;
    const end = m.startup + m.active + Math.round(m.recovery * scale);
    if (this.moveTime < startup) return 'startup';
    if (this.moveTime < activeEnd) return 'active';
    if (this.moveTime < end) return 'recovery';
    return null;
  }

  moveTotal() {
    const m = MOVES[this.move];
    const scale = this.move === 'light' || this.move === 'heavy' ? this.def.recoveryScale : 1;
    return m.startup + m.active + Math.round(m.recovery * scale);
  }

  // The attacking fist/foot point while the move is active, for hit tests.
  attackPoint() {
    const m = MOVES[this.move];
    const reach = m.range * this.def.reach;
    return { x: this.x + this.facing * (this.width / 2 + reach * 0.6), y: this.top + this.height * 0.45, range: reach };
  }

  takeHit(damage, knockback, hitstun, blocked) {
    if (blocked) {
      this.health = Math.max(0, this.health - Math.max(1, Math.round(damage * 0.12)));
      this.meter = Math.min(100, this.meter + 4);
      this.vx = this.facing * -knockback * 0.4;
      this.flash = 3;
      return;
    }
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(100, this.meter + 4);
    this.state = STATE.HIT;
    this.stateTime = 0;
    this.hitstun = hitstun;
    this.move = null;
    this.vx = this.facing * -knockback;
    this.flash = 5;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.stateTime = 0;
      this.vy = -7;
      this.onGround = false;
    }
  }

  step(controls, opponent) {
    this.stateTime += 1;
    if (this.flash > 0) this.flash -= 1;
    if (this.state === STATE.KO || this.state === STATE.WIN) {
      this.applyPhysics();
      return;
    }
    if (this.state === STATE.HIT) {
      this.applyPhysics();
      if (this.stateTime >= (this.hitstun || 10)) {
        this.state = STATE.IDLE;
        this.stateTime = 0;
      }
      return;
    }
    if (this.state === STATE.ATTACK) {
      this.moveTime += 1;
      if (this.movePhase() === null) {
        this.move = null;
        this.state = STATE.IDLE;
        this.stateTime = 0;
      }
      this.applyPhysics();
      return;
    }

    // Face the opponent when free.
    this.facing = opponent.x >= this.x ? 1 : -1;

    // Blocking: hold back + on the ground, no movement, no attacks.
    this.blocking = !!controls.block && this.onGround;
    if (this.blocking) {
      this.state = STATE.BLOCK;
      this.vx = 0;
      this.applyPhysics();
      return;
    }

    if (controls.jumpPressed && this.onGround) {
      this.vy = this.def.jumpSpeed;
      this.onGround = false;
      this.state = STATE.JUMP;
      this.stateTime = 0;
    } else if (!this.onGround) {
      this.state = STATE.JUMP;
    } else if (controls.left || controls.right) {
      const dir = controls.left ? -1 : 1;
      this.vx = dir * this.def.walkSpeed;
      this.state = STATE.WALK;
      this.walkCycle += 1;
    } else {
      this.vx = 0;
      this.state = STATE.IDLE;
    }

    if (this.onGround) {
      if (controls.lightPressed) this.startMove('light');
      else if (controls.heavyPressed) this.startMove('heavy');
      else if (controls.specialPressed && this.meter >= MOVES.special.cost) this.startMove('special');
    }
    this.applyPhysics();
  }

  applyPhysics() {
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
    }
    if (this.x < ARENA.left + this.width / 2) this.x = ARENA.left + this.width / 2;
    if (this.x > ARENA.right - this.width / 2) this.x = ARENA.right - this.width / 2;
    // Fighters never pass through each other: push apart on overlap.
    if (this._other) {
      const other = this._other;
      const overlap = (this.width + other.width) / 2 - Math.abs(this.x - other.x);
      if (overlap > 0 && Math.abs(this.y - other.y) < 120) {
        const push = overlap / 2;
        if (this.x < other.x) { this.x -= push; other.x += push; }
        else { this.x += push; other.x -= push; }
      }
    }
  }
}
