import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// Relative base ("./") allows the built static portal + raw YAML index files
// to work identically on GitHub Pages (/market-index/), Cloudflare Pages (/),
// custom domains (market.platfarm.ai), or enterprise intranet mirrors.
export default defineConfig({
  root: "web",
  base: "./",
  plugins: [vue()],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
