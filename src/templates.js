// HTML shared by the pages. vite.config.js puts it into the pages at build time,
// so the finished site is plain HTML that works without JavaScript.
import { studio } from "./studio.config.js";
import { games, gamePaths } from "./games/index.js";

export const header = (theme) => `
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"${theme ? ` data-theme="${theme}"` : ""}>
  <a class="brand" href="/"><img src="/studio/logo_pixel.png" width="20" height="28" alt="" /><span>fern.fun</span></a>
  <nav aria-label="Main">
    <a href="/#games">Games</a>
    <a href="/#about">About</a>
    <a href="/#contact">Contact</a>
  </nav>
</header>`;

export const footer = () => `
<footer class="site-footer">
  <canvas class="soil" aria-hidden="true"></canvas>
  <p>© ${new Date().getFullYear()} ${studio.name}</p>
  <a href="/privacy/">Privacy</a>
  <a href="mailto:${studio.email}">${studio.email}</a>
</footer>`;

const megabytes = (bytes) => `${Math.round(bytes / 1024 / 1024)} MB`;

const lockedButton = (label) =>
  `<button class="game-button" type="button" disabled><span class="lock" aria-hidden="true"></span>${label}</button>`;

// A version of the game that runs in the browser
const browserVersion = (v, event) => `
    <h3>${v.title}</h3>
    <a class="game-button" href="${v.url}" data-count="${event}">${v.button}</a>
    <p class="download-meta">${v.note}</p>`;

export function downloadPanel(game, { previewReady = false } = {}) {
  const d = game.download;
  const url = d.url ?? (previewReady ? "#download" : null);
  if (d.url && !/^[0-9a-f]{64}$/.test(d.sha256 ?? "")) {
    throw new Error(`${game.title}: the download has a url but no valid SHA-256 checksum`);
  }

  const main = url
    ? `<a class="game-button game-button--main" href="${url}" data-count="download-${game.slug}">Download</a>
       <p class="download-meta">For ${d.platform}, version ${d.version}, ${megabytes(d.bytes)}. ${d.note}</p>`
    : `${lockedButton("Download")}
       <p class="download-meta">For ${d.platform}, not out yet</p>`;

  const safety = url
    ? `<dt>SHA-256</dt>
       <dd><code>${d.sha256}</code><button class="text-button" type="button" data-copy="${d.sha256}">Copy checksum</button></dd>
       <dt>Virus scan</dt>
       <dd>${d.scanned ? `<a href="https://www.virustotal.com/gui/file/${d.sha256}" target="_blank" rel="noopener">See the report on VirusTotal</a>` : "VirusTotal report coming soon"}</dd>`
    : `<dt>SHA-256</dt><dd>Comes with the download</dd>
       <dt>Virus scan</dt><dd>VirusTotal report comes with the download</dd>`;

  const stores = game.stores
    .map((s) =>
      s.url
        ? `<li><a class="game-button" href="${s.url}" data-count="store-${game.slug}">${s.name}</a></li>`
        : `<li>${lockedButton(s.name)}<p class="download-meta">Coming soon</p></li>`,
    )
    .join("");

  const demo = game.demo ? `<div class="demo">${browserVersion(game.demo, `demo-${game.slug}`)}</div>` : "";

  return `
<div class="download" id="download">
  ${demo}
  <h3>Get the full game</h3>
  ${main}
  <ul class="stores">${stores}</ul>
  <dl class="safety">${safety}</dl>
</div>`;
}

// What changed in the version that can be downloaded
const news = (game, { previewReady = false } = {}) =>
  game.download.url || previewReady
    ? `<section class="news">
  <h2>New in version ${game.download.version}</h2>
  <ul>${game.news.map((line) => `<li>${line}</li>`).join("")}</ul>
</section>`
    : "";

const stage = (game, heading) => `
  <div class="game-stage">
    <canvas class="game-scene" data-scene="${game.slug}" aria-hidden="true"></canvas>
    <div class="game-title">
      <${heading}><img class="game-logo" src="${game.logo.src}" width="${game.logo.width}" height="${game.logo.height}" alt="${game.title}" /></${heading}>
      <p class="game-tagline">${game.tagline}</p>
    </div>
  </div>`;

// One row in the list of games on the home page. Everything else is on the game's own page.
const gameCard = (game) => `
<article class="game game--${game.slug} game-card" data-theme-area="${game.slug}">
  ${stage(game, "h3")}
  <div class="game-card-text">
    <p class="game-status">${game.status}</p>
    <p class="game-summary">${game.summary}</p>
    <a class="game-button" href="/${game.slug}/" aria-label="${game.title}: ${game.more.button}">${game.more.button}</a>
    <p class="download-meta">${game.more.note}</p>
  </div>
</article>`;

// Structured data (schema.org), which tells search engines what the pages are about.
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c")}</script>`;

const organization = {
  "@type": "Organization",
  "@id": `${studio.url}/#studio`,
  name: studio.name,
  url: `${studio.url}/`,
  logo: `${studio.url}/studio/icon_512.png`,
  email: studio.email,
  description: `Indie game studio run by ${studio.author}`,
};

const homeData = () =>
  jsonLd({
    "@graph": [
      { "@type": "WebSite", "@id": `${studio.url}/#site`, name: studio.name, url: `${studio.url}/`, inLanguage: "en", publisher: { "@id": organization["@id"] } },
      organization,
    ],
  });

const gameData = (game) =>
  jsonLd({
    "@type": "VideoGame",
    name: game.title,
    url: `${studio.url}/${game.slug}/`,
    description: game.summary,
    image: game.images.map((src) => studio.url + src),
    genre: game.genres,
    gamePlatform: game.platforms,
    playMode: "SinglePlayer",
    inLanguage: "en",
    creativeWorkStatus: game.status,
    author: organization,
    publisher: { "@id": organization["@id"] },
  });

const testButton = (url, label, event) => `<a class="game-button" href="${url}"${event ? ` data-count="${event}"` : ""}>${label}</a>`;

export const sitemap = () =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...gamePaths, "privacy/"].map((path) => `  <url><loc>${studio.url}/${path}</loc></url>`).join("\n")}
</urlset>
`;

export const parts = (options) => ({
  header: header(),
  footer: footer(),
  "data:home": homeData(),
  games: games.map(gameCard).join(""),
  email: `<a class="email" href="mailto:${studio.email}">${studio.email}</a>`,
  ...Object.fromEntries(
    games.flatMap((g) => [
      [`header:${g.slug}`, header(g.slug)],
      [`data:game:${g.slug}`, gameData(g)],
      [`stage:${g.slug}`, stage(g, "h1")],
      ...(g.download ? [[`download:${g.slug}`, downloadPanel(g, options)], [`news:${g.slug}`, news(g, options)]] : []),
      ...(g.play ? [[`play:${g.slug}`, `<div class="download">${browserVersion(g.play, `play-${g.slug}`)}</div>`]] : []),
      ...(g.androidTest
        ? [[`test:group:${g.slug}`, testButton(g.androidTest.group, "Open group", `join-test-${g.slug}`)], [`test:store:${g.slug}`, testButton(g.androidTest.store, "Google Play")]]
        : []),
    ]),
  ),
});
