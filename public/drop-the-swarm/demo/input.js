// The camera and how the player moves it: drag, wheel, two fingers, WASD and arrow keys.
export class Camera {
  constructor(view) {
    Object.assign(this, { x: 0, y: 0, zoom: 1, follows: true });
    this.fingers = new Map();
    this.keys = new Set();
    view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, [e.clientX, e.clientY]); });
    for (const name of ['pointerup', 'pointercancel']) view.addEventListener(name, e => this.fingers.delete(e.pointerId));
    view.addEventListener('pointermove', e => this.moveFinger(e));
    view.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    view.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => this.keys.add(e.code));
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.fingers.clear(); });
  }

  /** Looks at a new battle, and follows it until the player moves the camera. */
  reset(focus) {
    this.follows = true;
    this.follow(focus, 1);
  }

  follow([x, y, halfWidth, halfHeight], share) {
    if (!this.follows) return;
    const fit = Math.min(innerWidth / 2 / Math.max(700, halfWidth), innerHeight / 2 / Math.max(450, halfHeight));
    this.x += (x - this.x) * share;
    this.y += (y - this.y) * share;
    this.zoom *= (Math.min(1.5, Math.max(0.05, fit)) / this.zoom) ** share;
  }

  update(seconds) {
    const held = (...codes) => codes.some(code => this.keys.has(code)) ? 1 : 0;
    const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
    if (x || y) this.move(x * 900 * seconds, y * 900 * seconds);
  }

  /** In units of the screen. */
  move(x, y) {
    this.follows = false;
    this.x += x / this.zoom;
    this.y += y / this.zoom;
  }

  moveFinger(e) {
    const before = this.fingers.get(e.pointerId);
    if (!before) return;
    const now = [e.clientX, e.clientY];
    const other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
    this.fingers.set(e.pointerId, now);
    const share = other ? 0.5 : 1;
    this.move((before[0] - now[0]) * share, (before[1] - now[1]) * share);
    if (other) {
      const distance = point => Math.max(20, Math.hypot(point[0] - other[0], point[1] - other[1])); // Close fingers would zoom wildly.
      this.zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, distance(now) / distance(before));
    }
  }

  zoomAt(x, y, factor) {
    this.follows = false;
    const zoom = Math.min(6, Math.max(0.05, this.zoom * factor));
    const dx = x - innerWidth / 2, dy = y - innerHeight / 2;
    this.x += dx / this.zoom - dx / zoom;
    this.y += dy / this.zoom - dy / zoom;
    this.zoom = zoom;
  }
}
