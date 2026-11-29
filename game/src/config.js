// Ember Clash — shared constants and the two fighters' definitions.
// One clear job: every number the rest of the game tunes against lives here.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const ARENA = { left: 90, right: 1190 };
export const GRAVITY = 0.9;
export const ROUND_TIME = 99;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

// A move: startup / active / recovery frames, reach in px, damage, hitstun frames,
// knockback px per frame, and the hitstop freeze applied on a clean hit.
export const MOVES = {
  light: { startup: 4, active: 3, recovery: 8, range: 78, damage: 6, hitstun: 11, knockback: 2.5, hitstop: 4, meter: 8 },
  heavy: { startup: 10, active: 4, recovery: 17, range: 102, damage: 12, hitstun: 17, knockback: 5, hitstop: 7, meter: 12 },
  special: { startup: 12, active: 2, recovery: 20, range: 60, damage: 8, hitstun: 14, knockback: 3, hitstop: 5, meter: 0, cost: 25 },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Dancer',
    color: '#ff7a1a',
    dark: '#c24e00',
    accent: '#ffd23f',
    skin: '#f2c29b',
    hair: '#2b1a12',
    width: 64,
    height: 148,
    walkSpeed: 4.6,
    jumpSpeed: -15.5,
    health: 100,
    reach: 1.0,
    // Kira is fast and light: quicker recovery, shorter reach, lighter hits.
    recoveryScale: 0.85,
    damageScale: 0.9,
    silhouette: 'slim',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Frost Breaker',
    color: '#2f9dff',
    dark: '#145a9e',
    accent: '#aee6ff',
    skin: '#e8b98d',
    hair: '#e8e8e8',
    width: 84,
    height: 168,
    walkSpeed: 3.4,
    jumpSpeed: -14,
    health: 100,
    reach: 1.15,
    // Bram is slow and heavy: longer reach, harder hits, slower recovery.
    recoveryScale: 1.15,
    damageScale: 1.15,
    silhouette: 'bulky',
  },
};

export const PROJECTILE = { speed: 7.5, radius: 16, damage: 8, life: 110 };
