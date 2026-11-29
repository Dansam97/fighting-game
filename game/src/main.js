// Ember Clash — wiring: the loop, the title screen and the frame assembly. One
// job: take input, step the world, draw the frame. Everything else lives in
// its own file.
import { GROUND_Y, VIEW } from './config.js';
import { Input, KEYS_P1, KEYS_P2 } from './input.js';
import { Sound } from './audio.js';
import { Render } from './render.js';
import { World, SCREEN } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
const sound = new Sound();
const render = new Render();
const world = new World(sound);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) stageShot(shotName, world);

// Title-screen buttons (must match world.js click rects).
const BTN_2P = { x: 390, y: 470, w: 230, h: 60 };
const BTN_CPU = { x: 660, y: 470, w: 230, h: 60 };

function drawTitle(mouse) {
  ctx.textAlign = 'center';
  // Logo.
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 22;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A two-player fighting game — first to 2 rounds takes the match', 640, 232);
  // Fighter portraits, posed on the stage.
  render.drawFighter(ctx, world.a, 40);
  render.drawFighter(ctx, world.b, 40);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('KIRA — Ember Dancer', 330, 640);
  ctx.fillStyle = '#aee6ff';
  ctx.fillText('BRAM — Frost Breaker', 950, 640);
  // Mode buttons.
  for (const [btn, label, hint] of [
    [BTN_2P, '2 PLAYERS', 'Enter'],
    [BTN_CPU, 'VS CPU', 'C'],
  ]) {
    const hover = mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
    ctx.fillStyle = hover ? '#ffd23f' : 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = hover ? '#1a1a1a' : '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`press ${hint} or click`, btn.x + btn.w / 2, btn.y + 82);
  }
  // Controls.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F light · G heavy · H special', 640, 588);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special', 640, 612);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Special needs 25 meter — land hits to charge it. Block to cut damage.', 640, 668);
}

function drawFrame() {
  ctx.save();
  // Screen shake on heavy hits.
  const s = world.combat.shake;
  if (s > 0) ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  const t = world.frozen ? 40 : world.time;
  render.drawStage(ctx, t);
  render.drawShadow(ctx, world.a);
  render.drawShadow(ctx, world.b);
  render.drawFighter(ctx, world.a, t);
  render.drawFighter(ctx, world.b, t);
  for (const p of world.combat.projectiles) render.drawProjectile(ctx, p);
  render.drawParticles(ctx, world.combat.particles);
  ctx.restore();

  if (world.screen === SCREEN.TITLE) {
    drawTitle(input.mouseIn(canvas));
    return;
  }
  render.drawHUD(ctx, world.a, world.b, world.timer, world.round);
  if (world.banner && (world.screen === SCREEN.INTRO || world.screen === SCREEN.ROUND_END || world.screen === SCREEN.MATCH_END)) {
    const color = world.banner === 'K.O.!' ? '#ff2e2e' : world.screen === SCREEN.MATCH_END ? '#ffd23f' : '#ffffff';
    render.banner(ctx, world.banner, world.bannerSub, color);
  }
  if (world.screen === SCREEN.MATCH_END) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Kira and Bram bow out — rematch any time.', 640, 420);
  }
}

function frame() {
  const p1 = input.read(KEYS_P1);
  const p2 = input.read(KEYS_P2);
  const mouse = input.mouseIn(canvas);
  world.step({ p1, p2 }, input, mouse);
  drawFrame();
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
