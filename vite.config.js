import { defineConfig } from "vite";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parts, sitemap } from "./src/templates.js";
import { gamePaths, testPaths } from "./src/games/index.js";

const page = (file) => resolve(__dirname, file);

// Replaces <!-- part:name --> in the pages with the HTML from src/templates.js.
const templates = () => ({
  name: "fern-templates",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap() });
  },
  transformIndexHtml: {
    enforce: "pre",
    transform(html, ctx) {
      // Local preview only: add ?ready to an address to see the download as if it were out.
      const previewReady = Boolean(ctx.server) && /[?&]ready\b/.test(ctx.originalUrl ?? "");
      const all = parts({ previewReady });
      return html.replace(/<!-- part:([\w:-]+) -->/g, (_, name) => {
        if (!(name in all)) throw new Error(`Unknown page part: ${name}`);
        return all[name];
      });
    },
  },
});

// The files of a Unity build keep their names between versions. A mark made from their content
// stops browsers from mixing files of an old and a new version.
const unityVersions = (folders) => {
  let out;
  return {
    name: "fern-unity-versions",
    apply: "build",
    configResolved(config) { out = resolve(config.root, config.build.outDir); },
    closeBundle() {
      for (const folder of folders) {
        const file = resolve(out, folder, "index.html");
        const marked = readFileSync(file, "utf8").replace(/"(Build\/[^"?]+)"/g, (_, path) => {
          const mark = createHash("sha256").update(readFileSync(resolve(out, folder, path))).digest("hex").slice(0, 10);
          return `"${path}?v=${mark}"`;
        });
        writeFileSync(file, marked);
      }
    },
  };
};

export default defineConfig({
  base: "/",
  appType: "mpa",
  plugins: [templates(), unityVersions(["idleworld/play"])],
  build: {
    rollupOptions: {
      input: [page("index.html"), page("404.html"), page("privacy/index.html"), ...[...gamePaths, ...testPaths].map((path) => page(`${path}index.html`))],
    },
  },
});
