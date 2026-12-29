import { defineConfig } from "vite";

export default defineConfig({
  // `output/` holds local tools and test results by the thousand; watching it keeps a CPU core busy.
  server: { watch: { ignored: ["**/output/**"] } },
});
