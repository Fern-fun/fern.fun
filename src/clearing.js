// The forest clearing behind "About" and "Contact": a workbench with a live screen,
// a mailbox that opens when the e-mail link is pointed at, ferns and fireflies.
import { runWhileVisible } from "./loop.js";
import { makeFern, paintFern, random, RAMP, FAR } from "./fern.js";

const load = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };
const MID = [[19, 41, 26], [24, 58, 33], [33, 84, 44], [48, 118, 56], [70, 150, 66]];
const SCREEN = { x: 23, y: 7, w: 22, h: 15 };

export async function startClearing(canvas, { calm }) {
  const [bench, box, boxOpen, lancer, stinger] = await Promise.all([
    "/studio/workbench.png", "/studio/mailbox.png", "/studio/mailbox_open.png",
    "/games/drop-the-swarm/lancer.png", "/games/drop-the-swarm/stinger.png",
  ].map(load));
  const ctx = canvas.getContext("2d");
  const section = canvas.parentElement;
  const mail = section.querySelector(".email");
  const layer = document.createElement("canvas"), layerCtx = layer.getContext("2d");
  let w = 0, h = 0, back, image, ferns = [], flies = [], ground = 0, benchX = 0, boxX = 0, time = 0, open = false;

  function drawBack() {
    const next = random(11);
    back = document.createElement("canvas"); back.width = w; back.height = h;
    const c = back.getContext("2d");
    // Tree trunks, the nearer the lighter
    for (const [color, edge, every, min, max] of [["#101b14", "#121f17", 17, 3, 7], ["#14241a", "#1a2e21", 46, 7, 13]]) {
      for (let x = next() * every - 8; x < w; x += every * (0.6 + next())) {
        const tw = Math.round(min + next() * (max - min)), left = Math.round(x);
        c.fillStyle = color; c.fillRect(left, 0, tw, h);
        c.fillStyle = edge; c.fillRect(left, 0, 1, h);
        for (let y = 0; y < h; y += 4 + Math.floor(next() * 14)) c.fillRect(left + 1 + Math.floor(next() * (tw - 2)), y, 1, 2 + Math.floor(next() * 5));
        for (let i = 0; i < 6; i++) { c.fillStyle = color; c.fillRect(left - i, ground - 6 + i, tw + i * 2, 1); }
      }
    }
    // Light from the screen, in flat steps
    const gx = benchX + 34, gy = ground - 42;
    for (const [r, a] of [[50, 0.05], [38, 0.05], [27, 0.06]]) {
      c.fillStyle = `rgba(105,245,103,${a})`;
      for (let y = -r; y <= r; y++) { const half = Math.floor(Math.sqrt(r * r - y * y)); c.fillRect(gx - half, gy + y, half * 2, 1); }
    }
    // Ground
    for (let x = 0; x < w; x++) {
      const top = ground + Math.round(Math.sin(x * 0.05) * 1.2 + Math.sin(x * 0.017) * 1.5), blade = Math.floor(next() * next() * 5);
      c.fillStyle = "#17120c"; c.fillRect(x, top, 1, h);
      c.fillStyle = "#23602f"; c.fillRect(x, top - blade, 1, 4 + blade);
      c.fillStyle = "#3fa344"; c.fillRect(x, top - blade, 1, 2);
      if (next() < 0.4) { c.fillStyle = "#23602f"; c.fillRect(x, top + 3, 1, 2 + Math.floor(next() * 3)); }
    }
  }

  function layout() {
    const pixel = canvas.clientWidth < 700 ? 3 : 4;
    const nw = Math.ceil(canvas.clientWidth / pixel), nh = Math.ceil(canvas.clientHeight / pixel);
    if (nw === w && nh === h) return;
    w = canvas.width = layer.width = nw; h = canvas.height = layer.height = nh;
    image = layerCtx.createImageData(w, h);
    ground = h - 10;
    const at = (name) => Math.round((section.querySelector(name).getBoundingClientRect().left - section.getBoundingClientRect().left) / pixel);
    const wide = pixel === 4;
    benchX = wide ? at(".about") + 4 : 3;
    boxX = wide ? at(".contact") + 20 : w - 46;
    const plant = (x, size, seed, flip, ramp) => ({ root: Math.round(x), base: ground, size, ramp, cells: makeFern(size, seed, flip) });
    ferns = wide
      ? [plant(benchX + 98, 62, 3, 1, FAR), plant(boxX + 70, 74, 4, -1, FAR), plant(w * 0.97, 92, 6, -1, FAR),
         plant(benchX + 116, 40, 7, -1, MID), plant(boxX + 92, 50, 8, 1, MID), plant(w * 0.93, 58, 2, -1, RAMP), plant(benchX - 12, 34, 5, 1, MID)]
      : [plant(w * 0.55, 60, 3, 1, FAR), plant(w * 0.92, 66, 4, -1, FAR), plant(w * 0.65, 26, 7, -1, MID)];
    const next = random(3);
    flies = Array.from({ length: Math.round(w / 14) }, () => ({ x: next() * w, y: h * 0.35 + next() * h * 0.55, a: next() * 9, b: next() * 9 }));
    drawBack();
  }

  function drawScreen(x, y) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, SCREEN.w, SCREEN.h); ctx.clip();
    ctx.fillStyle = "#0b1730"; ctx.fillRect(x, y, SCREEN.w, SCREEN.h);
    ctx.fillStyle = "#8c9db5";
    for (let i = 0; i < 7; i++) ctx.fillRect(x + SCREEN.w - Math.floor((time * (4 + (i % 3) * 3) + i * 9) % SCREEN.w) - 1, y + (i * 5) % SCREEN.h, 1, 1);
    const t = time % 7; // the lancer waits, the stingers cross, bolts fly
    const ly = y - 1 + Math.round(Math.sin(time * 1.7) * 2);
    ctx.drawImage(lancer, x - 3, ly);
    const sx = Math.round(x + SCREEN.w - (t - 1) * 7);
    if (t < 3) { ctx.save(); ctx.translate(sx + 16, 0); ctx.scale(-1, 1); ctx.drawImage(stinger, 0, ly); ctx.restore(); }
    if (t > 2 && t < 3) { ctx.fillStyle = "#8fdcff"; ctx.fillRect(x + 12 + Math.floor((t * 24) % 8), ly + 8, 3, 1); }
    if (t >= 3 && t < 3.5) { ctx.fillStyle = "#ff9a2e"; for (let i = 0; i < 9; i++) ctx.fillRect(sx + 7 + Math.round(Math.cos(i * 2.4) * (t - 2.8) * 11), ly + 8 + Math.round(Math.sin(i * 2.4) * (t - 2.8) * 11), 1, 1); }
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(back, 0, 0);
    image.data.fill(0);
    for (const fern of ferns) paintFern(image, fern, calm ? 0 : time, 0);
    layerCtx.putImageData(image, 0, 0);
    ctx.drawImage(layer, 0, 0);
    const benchY = ground - bench.height + 3;
    ctx.drawImage(bench, benchX, benchY);
    drawScreen(benchX + SCREEN.x, benchY + SCREEN.y);
    ctx.fillStyle = "#a3b8a7"; // steam from the mug
    for (let i = 0; i < 3; i++) { const rise = (time * 3 + i * 3) % 9; ctx.fillRect(benchX + 55 + Math.round(Math.sin(rise + i)), benchY + 23 - Math.floor(rise), 1, 1); }
    ctx.drawImage(open ? boxOpen : box, boxX, ground - box.height + 3);
    for (const f of flies) {
      const glow = Math.sin(time * 1.3 + f.a * 3);
      if (glow < -0.2) continue;
      const x = Math.round(f.x + Math.sin(time * 0.4 + f.a) * 9), y = Math.round(f.y + Math.cos(time * 0.55 + f.b) * 6);
      if (glow > 0.5) { ctx.fillStyle = "rgba(173,247,72,.22)"; ctx.fillRect(x - 1, y - 1, 3, 3); }
      ctx.fillStyle = "#adf748"; ctx.fillRect(x, y, 1, 1);
    }
  }

  const setOpen = (value) => { open = value; draw(); };
  layout(); time = 2; draw();
  for (const name of ["pointerenter", "focus"]) mail.addEventListener(name, () => setOpen(true));
  for (const name of ["pointerleave", "blur"]) mail.addEventListener(name, () => setOpen(false));
  new ResizeObserver(() => { layout(); draw(); }).observe(canvas);
  if (!calm) runWhileVisible(canvas, 20, (dt) => { time += dt; draw(); });
}

// Under the clearing: the soil of the footer with roots, stones and a few sleeping seeds.
export function drawSoil(canvas) {
  const ctx = canvas.getContext("2d");
  const draw = () => {
    const pixel = canvas.clientWidth < 700 ? 3 : 4, next = random(8);
    const w = canvas.width = Math.ceil(canvas.clientWidth / pixel), h = canvas.height = Math.ceil(canvas.clientHeight / pixel);
    ctx.fillStyle = "#17120c"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h * 0.02; i++) { ctx.fillStyle = next() < 0.5 ? "#211a11" : "#0f0c08"; ctx.fillRect(Math.floor(next() * w), Math.floor(next() * h), 1 + Math.floor(next() * 2), 1); }
    const root = (x, y, length, side, color) => {
      ctx.fillStyle = color;
      for (let i = 0; i < length; i++) {
        ctx.fillRect(Math.round(x), Math.round(y), length - i > 14 ? 2 : 1, 1);
        y += 0.55 + next() * 0.5; x += side * (0.2 + next() * 0.9);
        if (next() < 0.06) side = -side;
        if (next() < 0.07 && length - i > 8) { root(x, y, (length - i) * 0.6, -side, color); ctx.fillStyle = color; }
      }
    };
    for (let x = 6; x < w; x += 16 + next() * 34) root(x, -2, 10 + next() * h * 0.9, next() < 0.5 ? -1 : 1, next() < 0.6 ? "#33261a" : "#443221");
    for (let i = 0; i < w / 50; i++) { // stones
      const x = Math.floor(next() * w), y = Math.floor(h * 0.3 + next() * h * 0.6), s = 3 + Math.floor(next() * 4);
      ctx.fillStyle = "#2c3029"; ctx.fillRect(x, y, s, 3); ctx.fillRect(x + 1, y - 1, s - 2, 5); ctx.fillStyle = "#43493d"; ctx.fillRect(x + 1, y - 1, s - 2, 1);
    }
  };
  draw();
  new ResizeObserver(draw).observe(canvas);
}
