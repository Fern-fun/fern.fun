# fern.fun

Website of the game studio [fern.fun](https://fern.fun). Plain HTML, CSS and a little JavaScript, built with [Vite](https://vitejs.dev/).

The whole site is in English, addresses included, because it is for players everywhere.

## Commands
- `npm run dev`: local preview. Add `?ready` to an address to see the download panel as if the game were out.
- `npm run build`: puts the finished site in `dist/`. It publishes nothing.

## Where things are
- `src/studio.config.js`: name, address and e-mail
- `src/templates.js`: header, footer, game card and download panel
- `src/studio.css`, `src/fern.js`: look of the studio and the growing fern
- `src/clearing.js`: the forest clearing behind About and Contact, and the soil in the footer
- `tools/draw_studio_art.py`: draws the pixel art in `public/studio/` (needs Pillow)
- `src/games/<game>/`: one folder per game with its texts and links (`game.js`), look (`theme.css`) and moving background (`scene.js`)
- `src/games/shared.css`: layout that all games share
- `public/games/<game>/`: art of the game
- `tools/make_pixel_font.py`: makes the web font from the game's bitmap font (needs Pillow and fontTools)

## Publishing a new version of a game
1. Put the file in `drop-the-swarm/download/` of the published repository (fern-fun.github.io), not in this one. GitHub refuses files over 100 MB.
2. Upload the same file to VirusTotal.
3. In the game's `game.js`, set `version`, `bytes`, `sha256`, `url` and `news`. The VirusTotal link is made from the checksum and shown once `scanned` is true.

## The Android test
`/drop-the-swarm/test/` explains how to join. It is not in the sitemap or menus: share the address. The links are in `androidTest` in `game.js`.

## Updating the browser demo
Replace the whole folder `public/drop-the-swarm/demo/` with a new export from the game's repository. Do not edit the files: the demo checks them by hash. `.gitattributes` keeps Git from changing their line endings, and the published repository needs the same rule.

## Counting visits
`src/count.js` sends visits and game clicks to our own counter (repository `stats`). The address is in `.env.production`; without it nothing is counted. What is counted is explained to visitors in `privacy/index.html`: keep that page true. Links with `data-count="<event>"` are counted; every event must also be listed in `src/config.js` of the counter. Mark links in videos and posts like this: `https://fern.fun/?from=youtube`.

## Updating IdleWorld
Replace the folder `public/idleworld/play/` with a new WebGL build and set the version in `src/games/idleworld/game.js`. Keep the address: the browser stores the saved games of players for it.

## Adding a game
1. Copy `src/games/drop-the-swarm/`, change its texts and look, and add it to `src/games/index.js`.
2. Make its page, like `drop-the-swarm/index.html`, and link its `theme.css` in `index.html`.

## License
The code is under the [MIT license](LICENSE). The game art, studio art, logos and texts are not: all rights reserved.
