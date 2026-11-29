// Ember Clash — the match: screens, rounds, timer and win flow. One job: what
// happens when. Fighters, combat and drawing live in their own files.
import { GROUND_Y, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { Fighter } from './fighter.js';
import { Combat } from './combat.js';
import { Pilot } from './ai.js';
import { makeRng } from './rng.js';

export const SCREEN = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};

export class World {
  constructor(sound) {
    this.sound = sound;
    this.combat = new Combat(sound);
    this.a = new Fighter('kira', 420, 1);
    this.b = new Fighter('bram', 860, -1);
    this.a._other = this.b;
    this.b._other = this.a;
    this.mode = '2p';
    this.screen = SCREEN.TITLE;
    this.screenTime = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.banner = null;
    this.bannerSub = null;
    this.frozen = false;
    this.time = 0;
    this.rng = makeRng(20261129);
    this.pilotB = new Pilot(makeRng(77));
    this.pilotA = new Pilot(makeRng(1234));
    this.emberClock = 0;
  }

  startMatch(mode) {
    this.mode = mode;
    this.a.roundsWon = 0;
    this.b.roundsWon = 0;
    this.round = 1;
    this.startRound();
    this.sound.round();
  }

  startRound() {
    this.a.reset(420, 1);
    this.b.reset(860, -1);
    this.combat.reset();
    this.timer = ROUND_TIME;
    this.screen = SCREEN.INTRO;
    this.screenTime = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'First to 2 rounds takes the match';
  }

  endRound(winner, reason) {
    this.screen = SCREEN.ROUND_END;
    this.screenTime = 0;
    if (winner) {
      winner.roundsWon += 1;
      winner.state = 'win';
      winner.stateTime = 0;
      const loser = winner === this.a ? this.b : this.a;
      if (loser.state !== 'ko') {
        loser.state = 'ko';
        loser.stateTime = 0;
      }
    }
    this.banner = reason === 'time' ? 'TIME UP' : 'K.O.!';
    this.bannerSub = winner ? `${winner.def.name} takes round ${this.round}` : 'Draw round — nobody scores';
    if (reason === 'ko') this.sound.ko();
  }

  endMatch() {
    this.screen = SCREEN.MATCH_END;
    this.screenTime = 0;
    const winner = this.a.roundsWon > this.b.roundsWon ? this.a : this.b;
    this.banner = `${winner.def.name} WINS`;
    this.bannerSub = 'Press Enter for the title screen';
    this.sound.round();
  }

  toTitle() {
    this.screen = SCREEN.TITLE;
    this.screenTime = 0;
    this.a.reset(420, 1);
    this.b.reset(860, -1);
    this.combat.reset();
    this.banner = null;
    this.bannerSub = null;
  }

  // One fixed step. `controls` is { p1, p2 } from Input.read, `keys` the raw
  // Input for title-screen shortcuts, `mouse` the canvas-space pointer.
  step(controls, keys, mouse) {
    if (this.frozen) return;
    this.time += 1;
    this.screenTime += 1;
    this.emberClock += 1;
    if (this.emberClock % 24 === 0) {
      this.combat.particles.ember(120 + this.rng() * 1040, GROUND_Y - 10);
    }

    if (this.screen === SCREEN.TITLE) {
      // Title poses: fighters idle, facing each other.
      this.a.state = 'idle';
      this.b.state = 'idle';
      this.a.facing = 1;
      this.b.facing = -1;
      if (keys.pressed.has('Enter')) this.startMatch('2p');
      else if (keys.pressed.has('KeyC')) this.startMatch('cpu');
      else if (mouse.clicked) {
        if (mouse.clickY > 470 && mouse.clickY < 530) {
          if (mouse.clickX > 390 && mouse.clickX < 620) this.startMatch('2p');
          else if (mouse.clickX > 660 && mouse.clickX < 890) this.startMatch('cpu');
        }
      }
      this.combat.step();
      return;
    }

    if (this.screen === SCREEN.INTRO) {
      if (this.screenTime === 70) {
        this.banner = 'FIGHT!';
        this.bannerSub = null;
        this.sound.round();
      }
      if (this.screenTime >= 100) {
        this.screen = SCREEN.FIGHT;
        this.screenTime = 0;
        this.banner = null;
      }
      this.combat.step();
      return;
    }

    if (this.screen === SCREEN.ROUND_END) {
      this.a.step({ left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, lightPressed: false, heavyPressed: false, specialPressed: false, jumpPressed: false }, this.b);
      this.b.step({ left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, lightPressed: false, heavyPressed: false, specialPressed: false, jumpPressed: false }, this.a);
      this.combat.step();
      if (this.screenTime >= 150) {
        if (this.a.roundsWon >= ROUNDS_TO_WIN || this.b.roundsWon >= ROUNDS_TO_WIN) this.endMatch();
        else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.screen === SCREEN.MATCH_END) {
      if (keys.pressed.has('Enter') || mouse.clicked) this.toTitle();
      this.combat.step();
      return;
    }

    // FIGHT
    if (this.combat.hitstop > 0) {
      this.combat.step();
      return;
    }
    this.timer -= STEP;
    const p1 = controls.p1;
    const p2 = this.mode === 'cpu' ? this.pilotB.read(this.b, this.a) : controls.p2;
    this.a.step(p1, this.b);
    this.b.step(p2, this.a);
    this.combat.launchSpecial(this.a);
    this.combat.launchSpecial(this.b);
    this.combat.resolveStrike(this.a, this.b);
    this.combat.resolveStrike(this.b, this.a);
    this.combat.stepProjectiles(this.a, this.b);
    this.combat.step();

    if (this.a.health <= 0 || this.b.health <= 0) {
      const winner = this.a.health > 0 ? this.a : this.b.health > 0 ? this.b : null;
      this.endRound(winner, 'ko');
    } else if (this.timer <= 0) {
      const winner = this.a.health === this.b.health ? null : this.a.health > this.b.health ? this.a : this.b;
      this.endRound(winner, 'time');
    }
  }
}
