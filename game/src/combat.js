// Ember Clash — combat resolution: who hits whom, projectiles, hitstop, sparks
// and particles. One job: the consequences of a swing. Fighter state lives in
// fighter.js, the match flow in world.js.
import { MOVES, PROJECTILE } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
  }

  spark(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = (speed || 6) * (0.4 + Math.random() * 0.8);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 14 + Math.random() * 10, max: 24, color, size: 4 + Math.random() * 5, gravity: 0.25 });
    }
  }

  dust(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      this.list.push({ x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.5, life: 18 + Math.random() * 8, max: 26, color: '#c9a876', size: 3 + Math.random() * 4, gravity: 0.05 });
    }
  }

  ember(x, y) {
    this.list.push({ x, y, vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.8, life: 60 + Math.random() * 40, max: 100, color: Math.random() < 0.5 ? '#ffb347' : '#ff7a1a', size: 1.5 + Math.random() * 2, gravity: -0.01 });
  }

  step() {
    for (let i = this.list.length - 1; i >= 0; i -= 1) {
      const p = this.list[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.life -= 1;
      if (p.life <= 0) this.list.splice(i, 1);
    }
  }
}

export class Combat {
  constructor(sound) {
    this.sound = sound;
    this.particles = new Particles();
    this.projectiles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.freezeFrames = 0;
  }

  reset() {
    this.projectiles = [];
    this.particles.list = [];
    this.hitstop = 0;
    this.shake = 0;
    this.freezeFrames = 0;
  }

  // Resolve one attacker's active swing against the defender. Returns 'hit',
  // 'blocked' or null. Called once per frame while the swing is active.
  resolveStrike(attacker, defender) {
    if (!attacker.move || attacker.moveHit) return null;
    if (attacker.movePhase() !== 'active') return null;
    const m = MOVES[attacker.move];
    const reach = m.range * attacker.def.reach;
    const gap = Math.abs(defender.x - attacker.x) - (attacker.width + defender.width) / 2;
    const vertical = Math.abs(defender.y - attacker.y) < 130;
    if (gap > reach || !vertical) return null;
    attacker.moveHit = true;
    const facingDefender = defender.facing === -attacker.facing || defender.x === attacker.x;
    const blocked = defender.blocking && facingDefender && defender.onGround;
    const dmg = Math.round(m.damage * attacker.def.damageScale);
    defender.takeHit(dmg, m.knockback, m.hitstun, blocked);
    attacker.meter = Math.min(100, attacker.meter + m.meter);
    const hx = attacker.x + attacker.facing * (attacker.width / 2 + reach * 0.5);
    const hy = defender.top + defender.height * 0.45;
    if (blocked) {
      this.particles.spark(hx, hy, '#aee6ff', 8, 4);
      this.sound.block();
    } else {
      this.particles.spark(hx, hy, attacker.move === 'heavy' ? '#ffd23f' : '#ffffff', attacker.move === 'heavy' ? 16 : 10, 7);
      this.hitstop = m.hitstop;
      this.shake = attacker.move === 'heavy' ? 7 : 3;
      if (attacker.move === 'heavy') this.sound.hitHeavy();
      else this.sound.hitLight();
    }
    return blocked ? 'blocked' : 'hit';
  }

  // A special launches a projectile at the end of its startup.
  launchSpecial(attacker) {
    if (attacker.move !== 'special' || attacker.moveHit) return;
    if (attacker.moveTime < MOVES.special.startup) return;
    attacker.moveHit = true;
    this.projectiles.push({
      x: attacker.x + attacker.facing * (attacker.width / 2 + 20),
      y: attacker.top + attacker.height * 0.4,
      vx: attacker.facing * PROJECTILE.speed,
      owner: attacker,
      life: PROJECTILE.life,
      color: attacker.id === 'kira' ? '#ff7a1a' : '#7ec8ff',
    });
    this.sound.special();
  }

  stepProjectiles(a, b) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.life -= 1;
      const target = p.owner === a ? b : a;
      const hitX = Math.abs(p.x - target.x) < target.width / 2 + PROJECTILE.radius;
      const hitY = p.y > target.top - 10 && p.y < target.y + 10;
      if (hitX && hitY && target.state !== 'ko') {
        const blocked = target.blocking && target.facing === -p.owner.facing && target.onGround;
        target.takeHit(PROJECTILE.damage, 3, 12, blocked);
        this.particles.spark(p.x, p.y, p.color, 12, 6);
        this.hitstop = 4;
        if (!blocked) this.sound.hitLight();
        else this.sound.block();
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.life <= 0 || p.x < 40 || p.x > 1240) this.projectiles.splice(i, 1);
    }
  }

  step() {
    if (this.hitstop > 0) this.hitstop -= 1;
    if (this.shake > 0) this.shake -= 1;
    this.particles.step();
  }
}
