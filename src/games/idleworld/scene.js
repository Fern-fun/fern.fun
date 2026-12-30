// A moonlit forest from the game, where wisps drift and one monster after another falls.
import { runWhileVisible } from "../../loop.js";

const SCALE = 2, SIZE = 32, FRAMES = 4, KINDS = 6;
const rand = (a, b) => a + Math.random() * (b - a);

async function load(name) {
  const image = new Image();
  image.src = `/games/idleworld/${name}`;
  await image.decode();
  return image;
}

export async function startScene(canvas, { calm }) {
  const [forest, monsters] = await Promise.all([load("forest.webp"), load("monsters.png")]);
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, time = 0, wisps = [], bits = [];
  let kind = 0, life = 1, wait = 1, flash = 0, gone = 0;

  function resize() {
    const nw = Math.ceil(canvas.clientWidth / SCALE), nh = Math.ceil(canvas.clientHeight / SCALE);
    if (nw === w && nh === h) return;
    w = canvas.width = nw; h = canvas.height = nh;
    ctx.imageSmoothingEnabled = false;
    wisps = Array.from({ length: Math.round(6 + w / 60) }, () => ({ x: rand(0, w), y: rand(h * 0.3, h), speed: rand(3, 9), phase: rand(0, 6), size: Math.random() < 0.3 ? 3 : 2 }));
  }

  function step(dt) {
    time += dt; flash -= dt;
    for (const p of wisps) {
      p.x += p.speed * dt; p.y += Math.sin(time * 0.9 + p.phase) * 4 * dt;
      if (p.x > w + 6) { p.x = -6; p.y = rand(h * 0.3, h); }
    }
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 160 * dt; b.life -= dt; }
    bits = bits.filter((b) => b.life > 0);
    if (gone > 0) {
      gone -= dt;
      if (gone <= 0) { kind = (kind + 1) % KINDS; life = 1; wait = 1.2; }
      return;
    }
    wait -= dt;
    if (wait > 0) return;
    life -= rand(0.14, 0.3); flash = 0.09; wait = rand(0.45, 0.8);
    const dead = life <= 0;
    for (let i = 0; i < (dead ? 26 : 6); i++) bits.push({ x: w / 2, y: ground() - SIZE / 2, vx: rand(-50, 50), vy: rand(-80, -10), life: rand(0.3, dead ? 0.9 : 0.5), gold: dead && i % 2 === 0 });
    if (dead) gone = 1.1;
  }

  // The monster stands below the logo.
  const ground = () => Math.round(h * 0.93);

  function draw() {
    const zoom = Math.max(w / forest.width, h / forest.height), fw = forest.width * zoom, fh = forest.height * zoom;
    ctx.drawImage(forest, (w - fw) / 2, (h - fh) / 2, fw, fh);
    ctx.fillStyle = "#0b1210"; ctx.globalAlpha = 0.35; ctx.fillRect(0, 0, w, h);
    for (const p of wisps) {
      const glow = 0.55 + 0.45 * Math.sin(time * 2 + p.phase), x = Math.round(p.x), y = Math.round(p.y);
      ctx.fillStyle = "#8df04a"; ctx.globalAlpha = 0.16 * glow; ctx.fillRect(x - 3, y - 3, p.size + 6, p.size + 6);
      ctx.fillStyle = "#c8ff7a"; ctx.globalAlpha = 0.4 + 0.6 * glow; ctx.fillRect(x, y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (gone <= 0) {
      const x = Math.round(w / 2 - SIZE / 2), y = ground() - SIZE;
      if (flash > 0) ctx.filter = "brightness(2.4)";
      ctx.drawImage(monsters, (Math.floor(time * 6) % FRAMES) * SIZE, kind * SIZE, SIZE, SIZE, x, y, SIZE, SIZE);
      ctx.filter = "none";
      ctx.fillStyle = "#14090c"; ctx.fillRect(x - 3, y - 7, SIZE + 6, 4);
      ctx.fillStyle = "#b3202a"; ctx.fillRect(x - 2, y - 6, Math.round((SIZE + 4) * Math.max(0, life)), 2);
    }
    for (const b of bits) { ctx.fillStyle = b.gold ? "#f0be54" : "#d8f0b0"; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
  }

  resize(); draw();
  new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
  if (!calm) runWhileVisible(canvas, 30, (dt) => { step(dt); draw(); });
}
