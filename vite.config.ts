import { defineConfig } from "vite";

export default defineConfig({
  // Served from a folder of the site, not from its root: every address is relative to the page.
  base: "./",
  // Code for the audio thread is fetched by address; written into the page it would not be allowed to run everywhere.
  build: { assetsInlineLimit: (file) => (file.endsWith(".worklet.js") ? false : undefined) },
  // `output/` holds local tools and test results by the thousand; watching it keeps a CPU core busy.
  server: { watch: { ignored: ["**/output/**"] } },
});
