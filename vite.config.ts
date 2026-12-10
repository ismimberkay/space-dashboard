import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  worker: {
    format: "es"
  },
  server: {
    proxy: {
      "/celestrak": {
        target: "https://celestrak.org",
        changeOrigin: true,
        rewrite: path => path.replace(/^\/celestrak/, "")
      }
    }
  },
  test: {
    environment: "node",
    globals: true
  }
});
