// Ember Clash — screenshot scenes. One job: put the real game into a fixed,
// deterministic state for each shot, so the screenshots are renders of the
// game's own code and the same every time. Nothing here draws; main.js does.
import { GROUND_Y } from './config.js';
import { SCREEN } from './world.js';

// A staged fighter: plain field assignments on the real objects, the same
// values a live match reaches.
function poseFighter(f, x, facing, state, opts) {
  f.reset(x, facing);
  f.state = state;
  f.stateTime = (opts && opts.stateTime) || 0;
  if (opts && opts.health !== undefined) f.health = opts.health;
  if (opts && opts.meter !== undefined) f.meter = opts.meter;
  if (opts && opts.roundsWon !== undefined) f.roundsWon = opts.roundsWon;
  if (opts && opts.move) {
    f.move = opts.move;
    f.moveTime = opts.moveTime || 0;
    f.moveHit = !!opts.moveHit;
  }
  if (opts && opts.y !== undefined) f.y = opts.y;
  if (opts && opts.vy !== undefined) f.vy = opts.vy;
}

export function stageShot(name, world) {
  const { a, b, combat } = world;
  combat.reset();
  world.frozen = true;
  world.round = 1;
  world.timer = 87;

  if (name === 'title') {
    world.screen = SCREEN.TITLE;
    poseFighter(a, 330, 1, 'idle');
    poseFighter(b, 950, -1, 'idle');
    a.meter = 40;
    b.meter = 65;
    return;
  }

  if (name === 'special') {
    world.screen = SCREEN.FIGHT;
    poseFighter(a, 480, 1, 'attack', { move: 'special', moveTime: 14, meter: 30 });
    poseFighter(b, 830, -1, 'block');
    b.meter = 80;
    a.health = 82;
    b.health = 74;
    combat.projectiles.push({
      x: 640, y: a.top + a.height * 0.4, vx: 7.5, owner: a, life: 90, color: '#ff7a1a',
    });
    combat.particles.spark(640, a.top + a.height * 0.4, '#ff7a1a', 10, 5);
    return;
  }

  if (name === 'ko') {
    world.screen = SCREEN.ROUND_END;
    world.screenTime = 40;
    poseFighter(a, 560, 1, 'win');
    poseFighter(b, 780, -1, 'ko');
    a.health = 41;
    b.health = 0;
    a.roundsWon = 1;
    a.meter = 55;
    world.banner = 'K.O.!';
    world.bannerSub = 'KIRA takes round 1';
    world.timer = 63;
    combat.particles.spark(780, GROUND_Y - 90, '#ffd23f', 18, 8);
    combat.particles.dust(780, GROUND_Y, 10);
    return;
  }

  // Default: 'fight' — a heavy swing landing mid-stage, sparks flying.
  world.screen = SCREEN.FIGHT;
  poseFighter(a, 560, 1, 'attack', { move: 'heavy', moveTime: 11, meter: 45 });
  poseFighter(b, 700, -1, 'hit', { stateTime: 4, health: 68 });
  a.health = 88;
  b.meter = 30;
  b.flash = 4;
  world.timer = 87;
  combat.particles.spark(660, b.top + b.height * 0.45, '#ffd23f', 22, 8);
  combat.particles.spark(660, b.top + b.height * 0.45, '#ffffff', 12, 6);
  combat.particles.spark(660, b.top + b.height * 0.45, '#ff7a1a', 10, 5);
  combat.shake = 0;
}
