// The studio's fern: a Barnsley fern, a plant that grows out of four small formulas,
// drawn with big pixels. It grows when the page opens and leans with the pointer.
import { runWhileVisible } from "./loop.js";

const PIXEL = 4;
export const RAMP = [[22, 48, 29], [35, 92, 46], [63, 163, 68], [105, 245, 103], [173, 247, 72]];
export const FAR = [[16, 30, 21], [19, 38, 25], [23, 47, 30], [27, 56, 35], [30, 62, 38]];

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Returns the fern's pixels as [x, up, shade, birth] relative to its root.
export function makeFern(height, seed, flip) {
  const next = random(seed), unit = height / 10, cells = new Map();
  let x = 0, y = 0;
  for (let i = 0; i < height * height * 2.2; i++) {
    const r = next(), px = x;
    if (r < 0.01) { x = 0; y = 0.16 * y; }
    else if (r < 0.86) { x = 0.85 * px + 0.04 * y; y = -0.04 * px + 0.85 * y + 1.6; }
    else if (r < 0.93) { x = 0.2 * px - 0.26 * y; y = 0.23 * px + 0.22 * y + 1.6; }
    else { x = -0.15 * px + 0.28 * y; y = 0.26 * px + 0.24 * y + 0.44; }
    const key = Math.round(x * unit * flip) + 4096 + Math.round(y * unit) * 8192;
    cells.set(key, (cells.get(key) ?? 0) + 1);
  }
  return [...cells].map(([key, hits]) => {
    const cx = (key % 8192) - 4096, up = Math.floor(key / 8192), h = up / height;
    const side = Math.abs(cx) / height;
    const shade = Math.min(4, Math.floor(Math.log2(hits + 1) * 0.75 + side * 5 + h * 0.9));
    return [cx, up, shade, h * 0.75 + side * 0.8];
  });
}

// Paints a fern into an image. `base` is the row it stands on, `grown` how much of it is out.
export function paintFern(image, { root, base, ramp, size, cells }, time, lean, grown = 9) {
  const { data, width } = image, sway = size * 0.022;
  for (const [cx, up, shade, birth] of cells) {
    if (birth > grown) continue;
    const h = up / size;
    const bend = time === 0 ? 0 : (Math.sin(time * 0.9 + h * 2.2 + root) * sway + lean * size * 0.07) * h * h;
    const x = root + cx + Math.round(bend), y = base - 1 - up;
    if (x < 0 || x >= width || y < 0) continue;
    const i = (y * width + x) * 4, c = ramp[shade];
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
}

export function growFern(canvas, { calm }) {
  const ctx = canvas.getContext("2d");
  let ferns = [], image, width, height, time = 0, lean = 0, aim = 0;

  function layout() {
    const w = Math.ceil(canvas.clientWidth / PIXEL), h = Math.ceil(canvas.clientHeight / PIXEL);
    if (w === width && h === height) return;
    width = canvas.width = w; height = canvas.height = h;
    image = ctx.createImageData(w, h);
    const wide = canvas.clientWidth > 800;
    const main = Math.round(wide ? Math.min(h * 0.93, w * 0.52) : Math.min(h * 0.46, w * 0.95));
    const plant = (at, size, seed, flip, ramp, delay) => ({ root: Math.round(w * at), delay, ramp, size, cells: makeFern(size, seed, flip) });
    ferns = [
      plant(wide ? 0.95 : 0.93, Math.round(main * 0.72), 5, -1, FAR, 0.5),
      plant(wide ? 0.56 : 0.16, Math.round(main * 0.5), 9, 1, FAR, 0.7),
      plant(wide ? 0.72 : 0.46, main, 2, 1, RAMP, 0),
    ];
  }

  function draw() {
    image.data.fill(0);
    for (const fern of ferns) {
      paintFern(image, { ...fern, base: height }, calm ? 0 : time, lean, (time - fern.delay) / 2.6);
    }
    ctx.putImageData(image, 0, 0);
  }

  layout();
  new ResizeObserver(() => { layout(); draw(); }).observe(canvas);
  if (calm) { time = 99; draw(); return; }
  addEventListener("pointermove", (e) => (aim = (e.clientX / innerWidth) * 2 - 1), { passive: true });
  runWhileVisible(canvas, 20, (dt) => {
    time += dt;
    lean += (aim - lean) * Math.min(1, dt * 1.5);
    draw();
  }, 3);
}
