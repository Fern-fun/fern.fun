import { defineConfig } from "vite";
import { resolve } from "node:path";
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

export default defineConfig({
  base: "/",
  appType: "mpa",
  plugins: [templates()],
  build: {
    rollupOptions: {
      input: [page("index.html"), page("404.html"), ...[...gamePaths, ...testPaths].map((path) => page(`${path}index.html`))],
    },
  },
});
