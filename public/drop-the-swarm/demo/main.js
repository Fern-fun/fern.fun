import { Renderer } from './renderer.js';
import { Camera } from './input.js';
import { SoundPlayer } from './sound.js';

const FULL_GAME = 'https://fern.fun/drop-the-swarm/';
const FLOATS = 10; // Per quad, as in DrawList.
const SHIPS = ['union/lancer', 'union/bastion', 'union/sovereign', 'swarm/stinger', 'swarm/ravager', 'swarm/leviathan', 'union/defence_station'];
const BOLTS = SHIPS.length, EFFECTS = BOLTS + 1;
// Large ships first, so that small ones are drawn above them.
const ORDER = [6, 2, 5, 1, 4, 0, 3];
const BATTLES = [
  { name: 'FIRST CONTACT', story: 'THE SWARM HAS FOUND YOUR COLONY. IT HAS MORE SHIPS, BUT YOU GIVE THE ORDERS.', sun: 'star_yellow', planet: 'planet_ocean_1' },
  { name: 'THE RAID', story: 'MORE ARE COMING. ONLY THE SHIPS YOU SAVED ARE THERE TO MEET THEM.', sun: 'star_blue', planet: 'planet_ice_2' },
  { name: 'THE HIVE FLEET', story: 'THE LAST AND LARGEST WAVE. STOP IT, AND THE COLONY LIVES.', sun: 'star_redgiant', planet: 'planet_ringed_1' },
];
const HINT = 'ATTACK: HUNT THE ENEMY. DEFEND: HOLD A LINE. RETREAT: SAVE SHIPS FOR THE NEXT BATTLE.';
const LONG_BATTLE = 100; // Seconds of game time until the hint to end it.
// The smallest windows in art pixels that both layouts fit into.
const WIDE = [324, 240], NARROW = [206, 300];
const element = id => document.getElementById(id);

const sound = new SoundPlayer();
const camera = new Camera(element('view'));
let game, runtime, renderer, pictures, sky;
let px = 2, speed = 1, order = 0, running = false, hasBattle = false, over = 0, battleSeconds = 0, last = 0, shown = 0;

/** A quad without rotation, from its centre and size. */
const quad = (x, y, width, height, light) => new Float32Array([width / 2, 0, 0, height / 2, x, y, light, light, light, 1]);

/** Makes everything as large as the window allows, with the panels beside or, in narrow windows, above each other. */
function fitWindow() {
  const wide = Math.min(innerWidth / WIDE[0], innerHeight / WIDE[1]), narrow = Math.min(innerWidth / NARROW[0], innerHeight / NARROW[1]);
  const size = Math.max(wide, narrow);
  // Whole pixels of the screen look best. In small windows readable text is more important.
  const step = Math.min(1 / devicePixelRatio, size < 2 ? 0.5 : 1);
  px = Math.max(0.5, Math.floor(size / step) * step);
  document.documentElement.classList.toggle('narrow', innerWidth / px < WIDE[0]);
  document.documentElement.style.setProperty('--px', `${px}px`);
  for (const image of [element('picture')]) image.style.width = image.naturalWidth ? `${image.naturalWidth * px * 0.65}px` : '';
}

async function loadImage(path) {
  const image = new Image();
  image.src = `art/${path}.png`;
  await image.decode();
  return { texture: renderer.texture(image), width: image.width, height: image.height };
}

function makeDisc(size) {
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const distance = Math.hypot(i % size - (size - 1) / 2, Math.floor(i / size) - (size - 1) / 2) / (size / 2);
    pixels[i * 4 + 3] = distance < 0.5 ? 255 : distance < 0.75 ? 153 : distance < 1 ? 64 : 0;
  }
  return pixels;
}

/** Loads the runtime and the pictures. Nothing of this is downloaded before the player wants to play. */
async function load(onProgress) {
  renderer = new Renderer(element('view'));
  const { dotnet } = await import('./framework/dotnet.js');
  const names = [...SHIPS.map(name => `ships/${name}`), ...BATTLES.flatMap(battle => [`sector/${battle.sun}`, `sector/${battle.planet}`])];
  const [started, ...images] = await Promise.all([
    dotnet.withModuleConfig({ onDownloadResourceProgress: onProgress }).create(), ...names.map(loadImage)]);
  runtime = started;
  game = (await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName)).SpaceSim.Web.DemoBattle;
  pictures = {
    ...Object.fromEntries(names.map((name, i) => [name, images[i]])),
    white: renderer.texture(new Uint8Array([255, 255, 255, 255]), 1), disc: renderer.texture(makeDisc(16), 16),
  };
}

function paintSky(battle) {
  if (sky) for (const texture of [sky.nebula, sky.dust]) renderer.gl.deleteTexture(texture);
  game.PaintSky(battle);
  sky = {
    nebula: renderer.texture(game.Nebula(), 1024, 512), dust: renderer.texture(game.Dust(), 512),
    sun: pictures[`sector/${BATTLES[battle].sun}`], planet: pictures[`sector/${BATTLES[battle].planet}`],
  };
}

function drawSky() {
  renderer.begin();
  // Far away, so it only drifts a little when the camera moves.
  renderer.fill(sky.nebula, 1024, 512, camera.x * 0.006 / px, camera.y * 0.006 / px, px);
  renderer.look(camera.x * 0.012, camera.y * 0.012, 1);
  renderer.draw(sky.sun.texture, quad(-innerWidth * 0.31, -innerHeight * 0.2, sky.sun.width * px, sky.sun.height * px, 0.62), 1);
  renderer.draw(sky.planet.texture, quad(innerWidth * 0.32, innerHeight * 0.16, sky.planet.width * px, sky.planet.height * px, 0.46), 1);
  renderer.fill(sky.dust, 512, 512, camera.x * 0.05 / px, camera.y * 0.05 / px, px);
}

function draw() {
  const halfWidth = innerWidth / 2 / camera.zoom, halfHeight = innerHeight / 2 / camera.zoom;
  game.Paint(camera.x - halfWidth, camera.y - halfHeight, camera.x + halfWidth, camera.y + halfHeight);
  const painted = performance.now();
  drawSky();
  renderer.look(camera.x, camera.y, camera.zoom);
  // The memory of .NET may have grown, which replaces this view.
  const memory = runtime.localHeapViewF32();
  const section = (index, texture, add) => {
    const count = game.CountOf(index), from = game.AddressOf(index) >> 2;
    renderer.draw(texture, memory.subarray(from, from + count * FLOATS), count, add);
    return count;
  };
  let visible = 0;
  for (const index of ORDER) visible += section(index, pictures[`ships/${SHIPS[index]}`].texture);
  section(BOLTS, pictures.white);
  section(EFFECTS, pictures.disc, true);
  return { painted, visible };
}

const stage = {
  onFrame: null, draw,
  get game() { return game; },
  get renderer() { return renderer; },
  watch(value) { running = value; last = performance.now(); if (value) camera.reset(game.Focus()); },
};

function frame(now) {
  requestAnimationFrame(frame);
  const interval = now - last, seconds = Math.min(Math.max(interval, 0) / 1000, 0.1);
  last = now;
  if (!running) return;
  const begin = performance.now();
  const ticks = game.Advance(seconds * speed);
  const ticked = performance.now();
  const { painted, visible } = draw();
  const end = performance.now();
  if (stage.onFrame) {
    stage.onFrame({ interval, ticks, visible, tick: ticked - begin, paint: painted - ticked, submit: end - painted, all: end - begin });
    return;
  }

  battleSeconds += seconds * speed;
  const heard = game.TakeSounds();
  if (speed) sound.playBattle(heard);
  camera.update(seconds);
  camera.follow(game.Focus(), 1 - Math.exp(-seconds * 1.2));
  if (now - shown > 200) refresh(now);
  if (over && now > over) endBattle();
}

function refresh(now) {
  shown = now;
  const union = game.ShipsLeft(0), swarm = game.ShipsLeft(1);
  element('union').textContent = union;
  element('swarm').textContent = swarm;
  element('unionBar').style.flex = union;
  element('swarmBar').style.flex = swarm;
  const isLong = battleSeconds > LONG_BATTLE && order === 1 && union > swarm * 0.7;
  element('hint').textContent = isLong ? 'THE SWARM IS WEAK NOW. ATTACK TO END THE BATTLE.' : HINT;
  element('hint').hidden = over > 0 || !(isLong || (game.Summary()[0] === 0 && battleSeconds < 25));
  if (!over && game.IsOver()) {
    over = now + 1800; // The last explosions are worth seeing.
    setSpeed(1);
    element('orders').hidden = true;
  }
}

function setOrder(value, send = true) {
  if (send && (value === order || !running || over)) return;
  order = value;
  if (send) { game.Order(value); sound.play('click'); }
  document.querySelectorAll('[data-order]').forEach(b => b.classList.toggle('active', +b.dataset.order === value));
}

function setSpeed(value) {
  speed = value;
  document.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('active', +b.dataset.speed === value));
}

/** paragraphs: text, or [text, class]. choices: { text, more, icon, link, go }. */
function show({ picture, title, paragraphs, choices }) {
  const image = element('picture');
  image.hidden = !picture;
  if (picture) { image.onload = fitWindow; image.src = `art/ui/${picture}.png`; }
  element('title').hidden = !title;
  element('title').textContent = title ?? '';
  element('text').replaceChildren(...paragraphs.map(paragraph => {
    const line = document.createElement('p');
    [line.textContent, line.className] = Array.isArray(paragraph) ? paragraph : [paragraph, ''];
    return line;
  }));
  element('choices').replaceChildren(...choices.map(choice => {
    const button = document.createElement(choice.link ? 'a' : 'button');
    button.append(choice.text);
    if (choice.icon) { const icon = new Image(); icon.src = `art/ui/${choice.icon}.png`; icon.alt = ''; button.prepend(icon); }
    if (choice.more) { const more = document.createElement('small'); more.textContent = choice.more; button.append(more); button.className = 'card'; }
    if (choice.link) Object.assign(button, { href: choice.link, target: window.top === window ? '_self' : '_blank', rel: 'noopener', className: 'button' });
    else button.onclick = () => { sound.play('click'); choice.go(); };
    return button;
  }));
  element('strength').hidden = true;
  element('dialog').hidden = false;
  element('dialog').scrollTop = 0;
}

const ships = count => `${count} ${count === 1 ? 'SHIP' : 'SHIPS'}`;

function newCampaign() {
  game.NewCampaign(1 + Math.floor(Math.random() * 1e6));
  brief();
}

function brief() {
  const [index, count, battleships, allFighters, frigates, stations, union, swarm, pursuers] = game.Summary();
  running = hasBattle = false;
  for (const id of ['strength', 'speeds', 'orders', 'hint']) element(id).hidden = true;
  paintSky(index);
  drawSky();
  const fighters = union - battleships - frigates, waiting = allFighters - fighters;
  show({
    title: `BATTLE ${index + 1} OF ${count}: ${BATTLES[index].name}`,
    paragraphs: [
      BATTLES[index].story,
      [`YOUR FLEET: ${ships(union)}`, 'union'],
      `BATTLESHIPS ${battleships}, FRIGATES ${frigates}, FIGHTERS ${fighters}${stations ? `, STATIONS ${stations}` : ''}`,
      ...(waiting ? [`FIGHTERS WAITING FOR A FREE HANGAR: ${waiting}`] : []),
      [`THE SWARM: ${ships(swarm)}`, 'swarm'],
      ...(pursuers ? [`${ships(pursuers)} OF THEM FOLLOWED YOUR RETREAT`] : []),
    ],
    choices: [{ text: 'TO BATTLE', go: startBattle }],
  });
}

function startBattle() {
  game.Begin();
  over = battleSeconds = shown = 0;
  camera.reset(game.Focus());
  setOrder(0, false);
  setSpeed(1);
  running = hasBattle = true;
  element('dialog').hidden = true;
  for (const id of ['strength', 'speeds', 'orders']) element(id).hidden = false;
  sound.play('jump');
}

function endBattle() {
  over = 0;
  running = false;
  element('speeds').hidden = true;
  const lostBefore = game.Summary()[10];
  const outcome = game.Finish(); // 0 won, 1 retreated, 2 destroyed.
  const now = game.Summary();
  const [index, count, , , , , , , , destroyed, lost, battleships, frigates, stations] = now;
  const union = now[2] + now[3] + now[4]; // With fighters that have no hangar.
  if (outcome === 2) {
    sound.play('battle_lost');
    show({
      picture: 'title_defeat', paragraphs: ['YOUR WHOLE FLEET IS GONE.', 'DEFEND LETS THEM COME TO YOUR GUNS. RETREAT IN TIME SAVES WHAT IS LEFT.'],
      choices: [{ text: 'TRY THIS BATTLE AGAIN', go: brief }, { text: 'NEW GAME', go: newCampaign }],
    });
  } else if (index === count - 1) {
    sound.play(outcome ? 'defeat' : 'victory');
    show({
      picture: outcome ? 'title_defeat' : 'title_victory',
      paragraphs: [
        outcome ? 'THE COLONY HAS FALLEN, BUT THE FLEET FIGHTS ON.' : 'THE SWARM IS BROKEN. THE COLONY LIVES.',
        [`SAVED ${ships(union)}`, 'union'],
        `DESTROYED ${destroyed}, LOST ${lost}`,
        'THIS DEMO SHOWS ONLY THE SPACE BATTLES. IN THE FULL GAME YOU LEAD THE WHOLE WAR: FIVE STAR SYSTEMS, PLANETS, SHIPYARDS AND A HIVE TO DESTROY.',
      ],
      choices: [{ text: 'SEE THE FULL GAME', link: FULL_GAME }, { text: 'PLAY AGAIN', go: newCampaign }],
    });
  } else {
    sound.play(outcome ? 'battle_lost' : 'battle_won');
    const go = choice => () => { game.Continue(choice); brief(); };
    show({
      title: outcome ? 'RETREATED' : 'BATTLE WON',
      paragraphs: [
        [`SAVED ${ships(union)}, LOST ${lost - lostBefore}`, 'union'],
        `THEY FIGHT IN THE NEXT BATTLE TOO, AGAINST ${BATTLES[index + 1].name}. CHOOSE WHAT JOINS THEM.`],
      choices: [
        { text: `${battleships} BATTLESHIPS`, more: 'LONG GUNS AND 10 FIGHTERS EACH', icon: 'icon_union_battleship', go: go(0) },
        { text: `${frigates} FRIGATES`, more: 'STRONG WHEN THEY ATTACK LATE', icon: 'icon_union_frigate', go: go(1) },
        { text: `${stations} STATIONS`, more: 'FOR ONE BATTLE. FALL BACK ON THEM', icon: 'icon_union_defence_station', go: go(2) },
      ],
    });
  }
}

async function play() {
  const button = element('play');
  button.disabled = true;
  sound.start();
  const began = performance.now();
  try {
    await load((loaded, total) => { button.textContent = `LOADING ${Math.round(100 * loaded / Math.max(1, total))}%`; });
  } catch (error) {
    console.error(error);
    show({
      picture: 'logo', paragraphs: ['THE DEMO CANNOT START IN THIS BROWSER.', 'IT NEEDS WEBGL 2 AND A CURRENT BROWSER.'],
      choices: [{ text: 'TRY AGAIN', go: () => location.reload() }, { text: 'SEE THE GAME', link: FULL_GAME }],
    });
    return;
  }

  last = performance.now();
  requestAnimationFrame(frame);
  if (query.has('bench')) {
    element('dialog').hidden = true;
    paintSky(0);
    (await import('./bench.js')).runBench(stage, query, performance.now() - began);
  } else {
    newCampaign();
  }
}

document.querySelectorAll('[data-order]').forEach(b => { b.onclick = () => { b.blur(); setOrder(+b.dataset.order); }; });
document.querySelectorAll('[data-speed]').forEach(b => { b.onclick = () => { b.blur(); setSpeed(+b.dataset.speed); }; });
const showSound = () => { element('sound').classList.toggle('muted', sound.muted); };
element('sound').onclick = () => { sound.toggle(); showSound(); };
showSound();
// Phones by Apple have no full screen for pages.
element('fullscreen').hidden = !document.fullscreenEnabled;
element('fullscreen').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
let before = 1;
addEventListener('keydown', e => {
  if (!running || e.repeat || over) return;
  const orders = { Digit1: 0, Digit2: 1, Digit3: 2 };
  if (e.code in orders) setOrder(orders[e.code]);
  else if (e.code === 'Space') { e.preventDefault(); if (speed) { before = speed; setSpeed(0); } else setSpeed(before); }
  else if (e.code === 'Equal' || e.code === 'NumpadAdd') setSpeed(Math.min(4, Math.max(1, speed * 2)));
  else if (e.code === 'Minus' || e.code === 'NumpadSubtract') setSpeed(Math.max(1, speed / 2));
});
addEventListener('resize', () => {
  fitWindow();
  if (sky && !running) hasBattle ? draw() : drawSky();
});
if (element('picture').complete) fitWindow(); else element('picture').onload = fitWindow;
fitWindow();
element('play').onclick = play;
const query = new URLSearchParams(location.search);
if (query.has('bench')) play();
