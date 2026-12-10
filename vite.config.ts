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
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("astronomy-engine") || id.includes("satellite.js")) return "astro";
          if (id.includes("@ui-sdk")) return "ui-sdk";
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom")) return "react";
          return undefined;
        }
      }
    }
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
