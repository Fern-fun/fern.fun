// A small endless battle behind the logo, flown by the game's own sprites.
import { runWhileVisible } from "../../loop.js";

const SCALE = 2; // screen pixels per sprite pixel
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

const KINDS = {
  lancer: { side: 0, speed: 52, turn: 2.6, range: 70, reload: 0.7, hull: 3, size: 6 },
  bastion: { side: 0, speed: 16, turn: 0.7, range: 95, reload: 0.9, hull: 14, size: 12 },
  sovereign: { side: 0, big: true, range: 170, reload: 0.35, size: 34 },
  stinger: { side: 1, speed: 60, turn: 2.9, range: 42, reload: 0.8, hull: 1, size: 6 },
  ravager: { side: 1, speed: 24, turn: 1, range: 60, reload: 1, hull: 8, size: 12 },
  leviathan: { side: 1, big: true, range: 150, reload: 0.45, size: 34 },
};

async function loadSprites() {
  const sprites = {};
  await Promise.all(Object.keys(KINDS).map(async (name) => {
    const img = new Image();
    img.src = `/games/drop-the-swarm/${name}.png`;
    await img.decode();
    sprites[name] = img;
  }));
  return sprites;
}

// The two sides on the game's page: a tidy Union formation and a Swarm that fills the view.
async function startFleet(canvas, calm) {
  const sprites = await loadSprites(), ctx = canvas.getContext("2d"), union = canvas.dataset.fleet === "union";
  let w, h, ships, time = 0;
  function layout() {
    w = canvas.width = Math.ceil(canvas.clientWidth / SCALE); h = canvas.height = Math.ceil(canvas.clientHeight / SCALE);
    ships = [];
    const add = (name, x, y) => ships.push({ name, x, y, phase: rand(0, TAU), wobble: union ? 0.8 : rand(2, 7), speed: rand(14, 34) });
    if (union) {
      const cx = w * 0.42, cy = h / 2;
      add("sovereign", cx - 20, cy);
      for (const s of [-1, 1]) {
        add("bastion", cx + 34, cy + s * 20); add("bastion", cx + 4, cy + s * 38);
        for (let i = 0; i < 3; i++) add("lancer", cx + 74 - i * 16, cy + s * (6 + i * 13));
      }
    } else {
      add("leviathan", w * 0.6, h * 0.48);
      for (let i = 0; i < 7; i++) add("ravager", rand(0, w), rand(8, h - 8));
      for (let i = 0; i < w / 3.2; i++) add("stinger", rand(0, w), rand(4, h - 4));
    }
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 3 ? "#55627a" : "#8c9db5"; ctx.fillRect(Math.floor(((i * 53.7 + (union ? -1 : 1) * time * (6 + (i % 4) * 5)) % w + w) % w), (i * 37) % h, 1, 1); }
    for (const s of ships) {
      const img = sprites[s.name], big = s.name === "leviathan";
      const x = union || big ? s.x : (((s.x - time * s.speed) % (w + 40)) + w + 40) % (w + 40) - 20;
      const y = s.y + Math.sin(time * (union ? 1 : 2.4) + s.phase) * s.wobble * (big ? 0.4 : 1);
      ctx.setTransform(union ? 1 : -1, 0, 0, 1, Math.round(x), Math.round(y));
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  layout(); draw();
  let width = canvas.clientWidth;
  new ResizeObserver(() => { if (canvas.clientWidth !== width) { width = canvas.clientWidth; layout(); draw(); } }).observe(canvas);
  if (!calm) runWhileVisible(canvas, 30, (dt) => { time += dt; draw(); });
}

export async function startScene(canvas, { calm }) {
  for (const fleet of document.querySelectorAll("canvas[data-fleet]")) startFleet(fleet, calm);
  const sprites = await loadSprites();

  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, ships = [], bolts = [], sparks = [];

  function enter(s, anywhere) {
    const k = KINDS[s.name], left = k.side === 0;
    s.x = left ? rand(-60, anywhere ? w * 0.45 : -12) : rand(anywhere ? w * 0.55 : w + 12, w + 60);
    s.y = rand(10, h - 10);
    s.angle = left ? 0 : Math.PI;
    s.hull = k.hull; s.wait = rand(0, 1); s.away = 0; s.target = null;
    return s;
  }

  function resize() {
    const nw = Math.ceil(canvas.clientWidth / SCALE), nh = Math.ceil(canvas.clientHeight / SCALE);
    if (nw === w && nh === h) return;
    const first = !ships.length, widthChanged = Math.abs(nw - w) > 40;
    w = canvas.width = nw; h = canvas.height = nh;
    ctx.imageSmoothingEnabled = false;
    if (!first && !widthChanged) return;
    const amount = Math.min(1, (w * h) / 230000);
    const count = { lancer: 6 + 12 * amount, bastion: 1 + 3 * amount, stinger: 12 + 32 * amount, ravager: 2 + 5 * amount };
    ships = Object.entries(count).flatMap(([name, n]) => Array.from({ length: Math.round(n) }, () => enter({ name }, true)));
    // The big ships hold the edges, away from the logo.
    const edge = w > 500 ? 0.11 : 0.12;
    const high = w > 500 ? 0.36 : 0.13, low = w > 500 ? 0.66 : 0.88;
    ships.push({ name: "sovereign", x: w * edge, y: h * high, baseY: h * high, angle: 0, wait: 0, phase: 0 });
    ships.push({ name: "leviathan", x: w * (1 - edge), y: h * low, baseY: h * low, angle: Math.PI, wait: 0, phase: 2 });
    bolts = []; sparks = [];
  }

  function pickTarget(s) {
    const enemies = ships.filter((o) => KINDS[o.name].side !== KINDS[s.name].side && o.x > 0 && o.x < w);
    return enemies[Math.floor(Math.random() * enemies.length)] ?? null;
  }

  function burst(x, y, n, side) {
    const colors = side ? ["#ff9a2e", "#dc5450", "#7f2a44"] : ["#fff3c4", "#4fc3ff", "#b9c7da"];
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(6, 40);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.2, 0.7), color: colors[i % 3] });
    }
  }

  function step(dt) {
    for (const s of ships) {
      const k = KINDS[s.name];
      if (!s.target || Math.random() < dt * 0.3) s.target = pickTarget(s);
      const t = s.target;
      const toTarget = t ? Math.atan2(t.y - s.y, t.x - s.x) : s.angle;
      const distance = t ? Math.hypot(t.x - s.x, t.y - s.y) : Infinity;

      if (k.big) {
        s.phase += dt * 0.35;
        s.y = s.baseY + Math.sin(s.phase) * 7;
      } else {
        // Fly at the target, break away when close, come around again.
        if (distance < k.size + 14 && s.away <= 0) { s.away = rand(0.7, 1.5); s.veer = rand(1.6, 2.8) * (Math.random() < 0.5 ? -1 : 1); }
        s.away -= dt;
        let want = s.away > 0 ? toTarget + s.veer : toTarget;
        if (s.y < 8) want = Math.PI / 2; else if (s.y > h - 8) want = -Math.PI / 2;
        const turn = Math.atan2(Math.sin(want - s.angle), Math.cos(want - s.angle));
        s.angle += Math.max(-k.turn * dt, Math.min(k.turn * dt, turn));
        s.x += Math.cos(s.angle) * k.speed * dt;
        s.y += Math.sin(s.angle) * k.speed * dt;
      }

      s.wait -= dt;
      const aim = Math.abs(Math.atan2(Math.sin(toTarget - s.angle), Math.cos(toTarget - s.angle)));
      if (s.wait <= 0 && distance < k.range && (k.big || k.size > 6 || aim < 0.35)) {
        s.wait = k.reload * rand(0.8, 1.3);
        const a = toTarget + rand(-0.09, 0.09);
        bolts.push({ x: s.x + Math.cos(a) * k.size * 0.7, y: s.y + Math.sin(a) * k.size * 0.7, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, side: k.side, life: k.range / 150 });
      }
    }

    for (const b of bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const s of ships) {
        const k = KINDS[s.name];
        if (k.side === b.side || Math.hypot(s.x - b.x, s.y - b.y) > k.size) continue;
        b.life = 0;
        burst(b.x, b.y, 2, k.side);
        if (!k.big && --s.hull <= 0) { burst(s.x, s.y, k.size * 2, k.side); enter(s, false); }
        break;
      }
    }
    for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    bolts = bolts.filter((b) => b.life > 0);
    sparks = sparks.filter((p) => p.life > 0);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const big of [true, false]) {
      for (const s of ships) {
        if (Boolean(KINDS[s.name].big) !== big) continue;
        const img = sprites[s.name];
        ctx.setTransform(Math.cos(s.angle), Math.sin(s.angle), -Math.sin(s.angle), Math.cos(s.angle), Math.round(s.x), Math.round(s.y));
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of bolts) {
      ctx.strokeStyle = b.side ? "#ff9a2e" : "#8fdcff";
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); ctx.stroke();
    }
    for (const p of sparks) { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  }

  const warmUp = () => { for (let i = 0; i < 120; i++) step(1 / 30); };
  resize(); warmUp(); draw();
  new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
  if (!calm) runWhileVisible(canvas, 60, (dt) => { step(dt); draw(); });
}
