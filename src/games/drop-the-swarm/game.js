const art = "/games/drop-the-swarm";

export const dropTheSwarm = {
  slug: "drop-the-swarm",
  title: "Drop the Swarm",
  logo: { src: `${art}/logo.png`, width: 288, height: 112 },
  tagline: "They have the numbers. You have the tactics.",
  summary:
    "A pixel-art space autobattler where you command the United Solar Union against an endless insect Swarm. You give the orders, your fleet does the fighting.",
  status: "In development",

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

  // The download goes live when `url` is set. Fill in all four values for the exact file
  // behind that link; the build stops if the checksum is missing.
  // The VirusTotal link is made from the checksum, so upload the same file there first.
  download: {
    platform: "Windows",
    version: "0.1.4",
    bytes: 74998181,
    sha256: "4dfe98a30d1724ab8fb2403a2faa449a14147c922ece2de3cb1da9e25246634a",
    url: null,
  },

  // A store without a url is shown as a locked button.
  stores: [
    { name: "Steam", url: null },
    { name: "Google Play", url: null },
  ],
};
