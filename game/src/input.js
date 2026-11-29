// Ember Clash — keyboard and mouse input, one job: turn raw events into the
// per-player control state the world reads each step. No game logic here.
export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'Comma', heavy: 'Period', special: 'Slash',
};

function blankControls() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, lightPressed: false, heavyPressed: false, specialPressed: false, jumpPressed: false };
}

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.anyKey = false;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      this.anyKey = true;
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });
    window.addEventListener('mousemove', (e) => {
      const r = e.target.getBoundingClientRect ? null : null;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    window.addEventListener('mousedown', (e) => {
      this.mouse.clicked = true;
      this.mouse.clickX = e.clientX;
      this.mouse.clickY = e.clientY;
    });
  }

  // Read one player's controls from a key map; edge-triggered presses are
  // consumed here so a single tap never fires twice.
  read(map) {
    const c = blankControls();
    c.left = this.down.has(map.left);
    c.right = this.down.has(map.right);
    c.jump = this.down.has(map.jump);
    c.block = this.down.has(map.block);
    c.light = this.down.has(map.light);
    c.heavy = this.down.has(map.heavy);
    c.special = this.down.has(map.special);
    c.lightPressed = this.pressed.has(map.light);
    c.heavyPressed = this.pressed.has(map.heavy);
    c.specialPressed = this.pressed.has(map.special);
    c.jumpPressed = this.pressed.has(map.jump);
    return c;
  }

  // Mouse position in canvas coordinates (the canvas is scaled to fit).
  mouseIn(canvas) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (this.mouse.x - r.left) * (canvas.width / r.width),
      y: (this.mouse.y - r.top) * (canvas.height / r.height),
      clicked: this.mouse.clicked,
      clickX: (this.mouse.clickX - r.left) * (canvas.width / r.width),
      clickY: (this.mouse.clickY - r.top) * (canvas.height / r.height),
    };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.anyKey = false;
  }
}
