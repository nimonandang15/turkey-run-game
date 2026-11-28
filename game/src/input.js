// Turkey Run: keyboard and mouse input, kept in one place.
// Keyboard: arrows / WASD to move and jump, Space to jump, Shift to dash,
// Down / S to slide, P to pause, M to mute, Enter to start or restart.
// Mouse: click a button, or click anywhere while running to jump.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.mouse = { x: 0, y: 0, down: false };

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const point = this.toCanvas(event);
      this.mouse.x = point.x;
      this.mouse.y = point.y;
      this.mouse.down = true;
      this.clicks.push(point);
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('pointermove', (event) => {
      const point = this.toCanvas(event);
      this.mouse.x = point.x;
      this.mouse.y = point.y;
    });
  }

  toCanvas(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  down(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  takeClicks() {
    const taken = this.clicks;
    this.clicks = [];
    return taken;
  }

  endFrame() {
    this.pressed.clear();
  }
}
