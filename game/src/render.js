// Ember Clash — all drawing: stage, fighters, HUD and banners. One job: what the
// player sees. It reads state, it never changes it.
import { GROUND_Y, VIEW } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export class Render {
  constructor() {
    this.time = 0;
  }

  drawStage(ctx, t) {
    this.time = t;
    // Sunset sky.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#2b1a4e');
    sky.addColorStop(0.45, '#7a2d5e');
    sky.addColorStop(0.75, '#e2603c');
    sky.addColorStop(1, '#ffb347');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);
    // Low sun.
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(640, 470, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,63,0.25)';
    ctx.beginPath();
    ctx.arc(640, 470, 110, 0, Math.PI * 2);
    ctx.fill();
    // Far mountains.
    ctx.fillStyle = '#4a2350';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(180, 430);
    ctx.lineTo(340, 560);
    ctx.lineTo(520, 420);
    ctx.lineTo(700, 580);
    ctx.lineTo(880, 440);
    ctx.lineTo(1060, 570);
    ctx.lineTo(1280, 460);
    ctx.lineTo(1280, 600);
    ctx.closePath();
    ctx.fill();
    // Near hills.
    ctx.fillStyle = '#33203f';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(240, 520);
    ctx.lineTo(480, 590);
    ctx.lineTo(760, 510);
    ctx.lineTo(1020, 590);
    ctx.lineTo(1280, 530);
    ctx.lineTo(1280, 600);
    ctx.closePath();
    ctx.fill();
    // Wooden floor.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#7d5230';
    for (let y = GROUND_Y + 18; y < VIEW.height; y += 30) ctx.fillRect(0, y, VIEW.width, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 40; x < VIEW.width; x += 160) ctx.fillRect(x, GROUND_Y, 3, VIEW.height - GROUND_Y);
    // Torches.
    this.drawTorch(ctx, 130, GROUND_Y, t);
    this.drawTorch(ctx, 1150, GROUND_Y, t);
  }

  drawTorch(ctx, x, y, t) {
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(x - 5, y - 58, 10, 58);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 9, y - 64, 18, 10);
    const flick = Math.sin(t * 0.35 + x) * 4;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(x, y - 96 - flick);
    ctx.quadraticCurveTo(x + 14, y - 78, x + 6, y - 62);
    ctx.quadraticCurveTo(x - 6, y - 62, x - 12, y - 78);
    ctx.quadraticCurveTo(x - 8, y - 86, x, y - 96 - flick);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(x, y - 84);
    ctx.quadraticCurveTo(x + 7, y - 72, x, y - 64);
    ctx.quadraticCurveTo(x - 7, y - 72, x, y - 84);
    ctx.fill();
    const glow = ctx.createRadialGradient(x, y - 78, 4, x, y - 78, 60);
    glow.addColorStop(0, 'rgba(255,180,60,0.35)');
    glow.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 78, 60, 0, Math.PI * 2);
    ctx.fill();
  }

  drawShadow(ctx, f) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, f.width * 0.62, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // A stylized fighter drawn from vector shapes. `pose` comes from the fighter's
  // state; `t` animates idle bob and walk cycles. Facing flips the drawing.
  drawFighter(ctx, f, t) {
    const d = f.def;
    const dir = f.facing;
    const slim = d.silhouette === 'slim';
    const h = f.height;
    const w = f.width;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(dir, 1);
    if (f.flash > 0 && f.flash % 2 === 0) ctx.globalAlpha = 0.55;
    if (f.state === 'ko') {
      // Lying flat on the ground.
      ctx.rotate(-Math.PI / 2 * 0.94);
      ctx.translate(0, -h * 0.5);
    }
    const bob = f.state === 'idle' ? Math.sin(t * 0.12) * 2 : 0;
    const hipY = -h * 0.52 + bob;
    const shoulderY = -h * 0.86 + bob;
    const headY = -h * 0.94 + bob;
    const legLen = h * 0.48;
    const step = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 14 : 0;
    const front = 1; // local +x is the fighter's front after the facing flip

    // Legs: a fighting stance — front foot forward, back foot planted behind —
    // so the fighter reads as a body, never a pole. Walk cycles swing them.
    const legW = slim ? 9 : 13;
    const stanceFront = 18;
    const stanceBack = -20;
    if (f.state === 'jump') {
      limb(ctx, 0, hipY, -14, hipY + legLen * 0.7, legW, d.dark);
      limb(ctx, 0, hipY, 16, hipY + legLen * 0.75, legW, d.dark);
    } else if (f.state === 'ko') {
      limb(ctx, 0, hipY, -w * 0.4, hipY + 6, legW, d.dark);
      limb(ctx, 0, hipY, w * 0.35, hipY + 10, legW, d.dark);
    } else if (f.state === 'walk') {
      limb(ctx, 0, hipY, stanceBack + step, 0, legW, d.dark);
      limb(ctx, 0, hipY, stanceFront - step * 0.8, 0, legW, d.dark);
    } else {
      limb(ctx, 0, hipY, stanceBack, 0, legW, d.dark);
      limb(ctx, 0, hipY, stanceFront, 0, legW, d.dark);
    }
    // Torso: slim tapered gi, or bulky armored chest.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    if (slim) {
      ctx.moveTo(-w * 0.26, hipY);
      ctx.lineTo(-w * 0.2, shoulderY);
      ctx.lineTo(w * 0.22, shoulderY);
      ctx.lineTo(w * 0.3, hipY);
    } else {
      ctx.moveTo(-w * 0.34, hipY);
      ctx.lineTo(-w * 0.36, shoulderY + 6);
      ctx.lineTo(w * 0.36, shoulderY + 6);
      ctx.lineTo(w * 0.34, hipY);
    }
    ctx.closePath();
    ctx.fill();
    // Belt / sash.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-w * 0.3, hipY - 8, w * 0.6, 7);
    if (!slim) {
      // Shoulder pads.
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.arc(-w * 0.3, shoulderY + 4, 13, 0, Math.PI * 2);
      ctx.arc(w * 0.3, shoulderY + 4, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    // Head.
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(w * 0.06, headY, slim ? 15 : 17, 0, Math.PI * 2);
    ctx.fill();
    // Hair / headband.
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(w * 0.06, headY - 4, slim ? 15 : 17, Math.PI, Math.PI * 2);
    ctx.fill();
    if (slim) {
      // Kira's headband + trailing ties.
      ctx.fillStyle = d.accent;
      ctx.fillRect(w * 0.06 - 16, headY - 8, 32, 5);
      const wave = Math.sin(t * 0.2) * 4;
      limb(ctx, w * 0.06 - 14, headY - 5, w * 0.06 - 34, headY + 6 + wave, 4, d.accent);
      limb(ctx, w * 0.06 - 14, headY - 5, w * 0.06 - 30, headY + 16 + wave, 4, '#ff7a1a');
    } else {
      // Bram's white topknot.
      ctx.fillStyle = d.hair;
      ctx.beginPath();
      ctx.arc(w * 0.06, headY - 18, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(w * 0.06 + 8, headY - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Arms by pose.
    const armW = slim ? 8 : 11;
    const handY = shoulderY + 26;
    if (f.state === 'block') {
      limb(ctx, -w * 0.2, shoulderY + 6, w * 0.3, handY - 6, armW, d.skin);
      limb(ctx, w * 0.2, shoulderY + 6, w * 0.34, handY - 14, armW, d.skin);
      ctx.fillStyle = 'rgba(174,230,255,0.35)';
      rr(ctx, w * 0.28, shoulderY - 6, 8, 52, 4);
      ctx.fill();
    } else if (f.state === 'attack' && f.move) {
      const phase = f.movePhase();
      const reach = f.move === 'heavy' ? 52 : f.move === 'light' ? 38 : 30;
      const ext = phase === 'active' ? reach : phase === 'startup' ? reach * 0.35 : reach * 0.5;
      if (f.move === 'special') {
        // Arm raised, orb gathering at the palm.
        limb(ctx, w * 0.2, shoulderY + 6, w * 0.42, shoulderY - 22, armW, d.skin);
        ctx.fillStyle = f.id === 'kira' ? '#ff7a1a' : '#7ec8ff';
        ctx.beginPath();
        ctx.arc(w * 0.46, shoulderY - 26, 12 + (phase === 'startup' ? 4 : 0), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(w * 0.46, shoulderY - 26, 5, 0, Math.PI * 2);
        ctx.fill();
        limb(ctx, -w * 0.2, shoulderY + 6, -w * 0.1, handY, armW, d.skin);
      } else {
        // Punch: front arm extended, rear arm tucked.
        limb(ctx, w * 0.2, shoulderY + 6, w * 0.2 + ext, handY - 4, armW, d.skin);
        ctx.fillStyle = d.dark;
        ctx.beginPath();
        ctx.arc(w * 0.2 + ext, handY - 4, 7, 0, Math.PI * 2);
        ctx.fill();
        limb(ctx, -w * 0.2, shoulderY + 6, -w * 0.05, handY + 8, armW, d.skin);
      }
    } else if (f.state === 'hit') {
      limb(ctx, -w * 0.2, shoulderY + 6, -w * 0.34, handY - 18, armW, d.skin);
      limb(ctx, w * 0.2, shoulderY + 6, w * 0.3, handY - 22, armW, d.skin);
    } else if (f.state === 'win') {
      limb(ctx, w * 0.2, shoulderY + 6, w * 0.34, shoulderY - 34, armW, d.skin);
      limb(ctx, -w * 0.2, shoulderY + 6, -w * 0.1, handY, armW, d.skin);
    } else {
      // Guard: both fists up in front.
      const sway = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 3 : Math.sin(t * 0.1) * 2;
      limb(ctx, -w * 0.2, shoulderY + 6, w * 0.26, handY - 10 + sway, armW, d.skin);
      limb(ctx, w * 0.2, shoulderY + 6, w * 0.3, handY - 2 - sway, armW, d.skin);
    }
    ctx.restore();
  }

  drawProjectile(ctx, p) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.35, p.color);
    glow.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  drawParticles(ctx, particles) {
    for (const p of particles.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  healthBar(ctx, x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
    ctx.fill();
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * frac);
    ctx.fillStyle = frac > 0.3 ? color : '#ff2e2e';
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, w, 3);
  }

  drawHUD(ctx, a, b, timer, round) {
    // Player 1 (left).
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(a.def.name, 40, 52);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(a.def.title, 40, 74);
    this.healthBar(ctx, 40, 84, 460, 22, a.health / a.def.health, '#ff7a1a', false);
    // Meter.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, 37, 112, 466, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(40, 115, 460 * (a.meter / 100), 6);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(52 + i * 26, 142, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Player 2 (right).
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(b.def.name, 1240, 52);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#aee6ff';
    ctx.fillText(b.def.title, 1240, 74);
    this.healthBar(ctx, 780, 84, 460, 22, b.health / b.def.health, '#2f9dff', true);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, 777, 112, 466, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(780 + 460 * (1 - b.meter / 100), 115, 460 * (b.meter / 100), 6);
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < b.roundsWon ? '#7ec8ff' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1228 - i * 26, 142, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timer.
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.arc(640, 96, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 106);
    // Round label.
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`ROUND ${round}`, 640, 152);
  }

  banner(ctx, text, sub, color) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 250, VIEW.width, 150);
    ctx.fillStyle = color || '#ffd23f';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText(text, 640, 340);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(sub, 640, 382);
    }
  }
}
