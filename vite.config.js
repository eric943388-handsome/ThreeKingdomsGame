import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  plugins: [viteSingleFile()],
  build: {
    sourcemap: false,
    cssCodeSplit: false,
    minify: "esbuild",
    assetsInlineLimit: 100000000
  },
  esbuild: {
    legalComments: "none",
    drop: ["console", "debugger"]
  }
});
