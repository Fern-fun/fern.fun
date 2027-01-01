import "./count.js";
import { growFern } from "./fern.js";
import { startClearing, drawSoil } from "./clearing.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

for (const canvas of document.querySelectorAll("canvas.fern"))
  growFern(canvas, { calm });

for (const canvas of document.querySelectorAll("canvas.clearing-scene"))
  startClearing(canvas, { calm });
for (const canvas of document.querySelectorAll("canvas.soil")) drawSoil(canvas);

// The menu bar takes on the look of the game it floats over and marks the current section.
const bar = document.querySelector(".site-header");
const links = [...bar.querySelectorAll("nav a")];
function updateBar() {
  const y = bar.getBoundingClientRect().top + bar.offsetHeight / 2;
  const over = (el) => {
    const r = el.getBoundingClientRect();
    return r.top <= y && r.bottom > y;
  };
  const game = [...document.querySelectorAll("[data-theme-area]")].find(over);
  // Dont turn it on. It doenst look good on home page with new look. lets keep it as comment for now.
  // if (game) bar.dataset.theme = game.dataset.themeArea;
  // else delete bar.dataset.theme;
  const line = innerHeight * 0.45;
  let here = links.filter((link) => {
    const r = document
      .getElementById(link.hash.slice(1))
      ?.getBoundingClientRect();
    // About and contact also own the drawing below their text.
    const extra = link.hash === "#games" ? 0 : 400;
    return r
      ? r.top <= line && r.bottom + extra > line
      : link.hash === "#games" && Boolean(game);
  });
  const top = (link) =>
    document.getElementById(link.hash.slice(1))?.getBoundingClientRect().top ??
    0;
  const lowest = Math.max(...here.map(top));
  here = here.filter((link) => lowest - top(link) < 10);
  for (const link of links) {
    if (here.includes(link)) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}
let queued = false;
const queueBar = () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      updateBar();
    });
  }
};
addEventListener("scroll", queueBar, { passive: true });
addEventListener("resize", queueBar);
updateBar();

// Each game brings its own moving background.
const scenes = import.meta.glob("./games/*/scene.js");
for (const canvas of document.querySelectorAll("canvas[data-scene]")) {
  scenes[`./games/${canvas.dataset.scene}/scene.js`]?.().then((m) =>
    m.startScene(canvas, { calm }),
  );
}

for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the text to copy it";
    }
    setTimeout(() => (button.textContent = label), 2000);
  });
}
