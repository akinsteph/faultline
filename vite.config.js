import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// Run the same headers during local production preview that Pages will use.
const previewHeaders = Object.fromEntries(
  readFileSync(new URL("./public/_headers", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const text = line.trim(),
        separator = text.indexOf(":");
      return [text.slice(0, separator), text.slice(separator + 1).trim()];
    }),
);

export default defineConfig({
  base: "./",
  build: { target: "es2022", sourcemap: false, chunkSizeWarningLimit: 780 },
  server: { host: "127.0.0.1", strictPort: true },
  preview: { host: "127.0.0.1", strictPort: true, headers: previewHeaders },
});
