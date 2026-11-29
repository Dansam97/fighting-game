// Ember Clash — CPU opponent: a simple readable pilot. One job: decide what the
// computer fighter does each frame. It approaches, strikes in range, blocks
// against incoming attacks, and spends meter on a special from mid-range.
import { MOVES } from './config.js';

export class Pilot {
  constructor(seed) {
    this.rng = seed;
    this.decision = 0;
    this.plan = 'approach';
    this.planTime = 0;
  }

  read(me, foe) {
    const c = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, lightPressed: false, heavyPressed: false, specialPressed: false, jumpPressed: false };
    if (me.state === 'ko' || me.state === 'win') return c;
    this.planTime -= 1;
    const gap = Math.abs(foe.x - me.x) - (me.width + foe.width) / 2;
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';

    if (this.planTime <= 0) {
      const r = this.rng();
      const foeAttacking = foe.state === 'attack' && foe.movePhase() === 'startup';
      if (foeAttacking && gap < 160 && r < 0.55) this.plan = 'block';
      else if (gap > 200 && r < 0.12) this.plan = 'jump-in';
      else if (gap < 110 && r < 0.55) this.plan = r < 0.3 ? 'heavy' : 'light';
      else if (gap < 320 && gap > 130 && me.meter >= MOVES.special.cost && r < 0.4) this.plan = 'special';
      else if (gap > 110) this.plan = 'approach';
      else this.plan = 'poke';
      this.planTime = 12 + Math.floor(this.rng() * 22);
    }

    if (this.plan === 'block') {
      c.block = true;
      return c;
    }
    if (this.plan === 'jump-in') {
      c[toward] = true;
      if (me.onGround) c.jumpPressed = true;
      return c;
    }
    if (this.plan === 'approach') {
      c[toward] = true;
      return c;
    }
    if (this.plan === 'light') {
      c.lightPressed = true;
      c.light = true;
      this.plan = 'recover';
      this.planTime = 20;
      return c;
    }
    if (this.plan === 'heavy') {
      c.heavyPressed = true;
      c.heavy = true;
      this.plan = 'recover';
      this.planTime = 30;
      return c;
    }
    if (this.plan === 'special') {
      c.specialPressed = true;
      c.special = true;
      this.plan = 'recover';
      this.planTime = 26;
      return c;
    }
    if (this.plan === 'poke') {
      // Shuffle just outside range, then dart in.
      if (this.rng() < 0.5) c[away] = true;
      else c[toward] = true;
      if (gap < 95 && this.rng() < 0.6) {
        c.lightPressed = true;
        c.light = true;
        this.plan = 'recover';
        this.planTime = 18;
      }
      return c;
    }
    return c;
  }
}
