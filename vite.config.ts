import { defineConfig } from "vite";

export default defineConfig({
  // Served from a folder of the site, not from its root: every address is relative to the page.
  base: "./",
  // `output/` holds local tools and test results by the thousand; watching it keeps a CPU core busy.
  server: { watch: { ignored: ["**/output/**"] } },
});
