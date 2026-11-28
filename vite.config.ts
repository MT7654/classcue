import { backend } from "./server/vite.mjs";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [backend()],
  base: "./",
  server: {
    watch: {
      ignored: [
        "**/evidence/**",
        "**/acceptance/**",
        "**/.sites-local/**",
        "**/.openai/**",
        "**/*.md",
      ],
    },
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  preview: { host: "127.0.0.1", port: 5173, strictPort: true },
});
