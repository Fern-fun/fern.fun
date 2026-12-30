// Every game gets its own folder with game.js (texts, links), theme.css (its look)
// and an optional scene.js (the moving background). Add new games to this list.
import { dropTheSwarm } from "./drop-the-swarm/game.js";
import { idleWorld } from "./idleworld/game.js";

export const games = [dropTheSwarm, idleWorld];

// Addresses of the pages of the games for search engines
export const gamePaths = games.flatMap((g) => [`${g.slug}/`, ...(g.privacy ? [`${g.slug}/privacy/`] : [])]);

// Pages that only people with the link should find: how to join a test
export const testPaths = games.flatMap((g) => (g.androidTest ? [`${g.slug}/test/`] : []));
