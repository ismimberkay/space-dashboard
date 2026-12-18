import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { defineConfig, type Plugin } from "vitest/config";
import { buildContentSecurityPolicy } from "./src/utils/csp";

function cspPlugin(contentSecurityPolicy: string): Plugin {
  return {
    name: "inject-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}" />`);
    }
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const contentSecurityPolicy = buildContentSecurityPolicy({
    llDev: env.VITE_USE_LL_DEV === "true",
    celestrakUrl: env.VITE_CELESTRAK_URL
  });
  return {
    base: command === "build" ? "./" : "/",
    plugins: [react(), tailwindcss(), cspPlugin(contentSecurityPolicy)],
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
  };
});
