const art = "/games/drop-the-swarm";

export const dropTheSwarm = {
  slug: "drop-the-swarm",
  title: "Drop the Swarm",
  logo: { src: `${art}/logo.png`, width: 288, height: 112 },
  tagline: "They have the numbers. You have the tactics.",
  summary:
    "A pixel-art space autobattler where you command the United Solar Union against an endless insect Swarm. You give the orders, your fleet does the fighting.",
  status: "In development",
  more: { button: "Game page", note: "More information, the Windows download and a demo for your browser." },

  // The page <slug>/privacy/, which Google Play links to. Change it before the game handles data differently.
  privacy: true,

  // For search engines
  genres: ["Strategy", "Autobattler", "Science fiction"],
  platforms: ["Windows", "Android"],
  images: [`${art}/share.jpg`, `${art}/keyart.png`],

  // A demo that runs in the browser. Its files are in public/drop-the-swarm/demo/.
  demo: {
    title: "Space battle demo",
    button: "Play demo",
    url: "/drop-the-swarm/demo/",
    note: "Plays in your browser. It shows only the space battles. The full game also has planets, shipyards and a galaxy map.",
  },

  // Closed test on Google Play, explained on the page test/.
  // Testers join the group. Then the store page asks them to become testers and lets them install the game.
  androidTest: {
    group: "https://groups.google.com/g/drop-the-swarm/about",
    store: "https://play.google.com/store/apps/details?id=com.droptheswarm.game",
  },

  // The download goes live when `url` is set. Fill in all four values for the exact file
  // behind that link; the build stops if the checksum is missing.
  // The VirusTotal link is made from the checksum. Upload the same file there first, and set
  // `scanned` once the report exists.
  download: {
    platform: "Windows 64-bit",
    version: "0.1.8",
    bytes: 75119454,
    sha256: "ab9d05f66af0aa69f9ce95bd162240c8688171681b245f3be983022856010e56",
    scanned: true,
    url: "/drop-the-swarm/download/DropTheSwarm-0.1.8-windows.zip",
    note: "Unpack the whole ZIP file, then start DropTheSwarm.exe.",
  },

  // From the game's changelog, for the version above
  news: [
    "Choose a small, medium or large map, with one, two or three hives. Destroy every hive to win.",
    "Custom maps: set the sectors, hives, routes and how fast the Swarm grows, and see the map before you start.",
    "The black hole Sagittarius A is always in the middle of the galaxy, and the Swarm comes from there.",
    "New planets, stars and asteroids, from crystal worlds to pulsars and triple stars.",
    "Battles and attacks are small tabs in one row. Press Tab to jump to the next battle.",
    "Press H to hide the interface during a battle.",
  ],

  // A store without a url is shown as a locked button.
  stores: [
    { name: "Steam", url: null },
    { name: "Google Play", url: null },
  ],
};
