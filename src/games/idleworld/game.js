const art = "/games/idleworld";

export const idleWorld = {
  slug: "idleworld",
  title: "IdleWorld",
  logo: { src: `${art}/logo.png`, width: 354, height: 72 },
  tagline: "Slay. Mine. Forge. Repeat.",
  summary:
    "A dark fantasy idle RPG. Slay monsters, mine ore, forge your own weapons and socket them with relics torn from bosses.",
  status: "Started in July 2024, now back in the works",
  more: { button: "Game page", note: "More information, screenshots and the game itself, free in your browser." },

  // For search engines
  genres: ["Idle", "Role-playing", "Dark fantasy"],
  platforms: ["Web browser"],
  images: [`${art}/share.jpg`, `${art}/slayer.webp`],

  // The Unity build is in public/idleworld/play/. Never change this address:
  // the browser keeps the players' saved games for it.
  play: {
    title: "Play it now",
    button: "Play",
    url: "/idleworld/play/",
    note: "Free, in your browser, version 0.6.6.2. The first start downloads about 15 MB.",
  },
};
