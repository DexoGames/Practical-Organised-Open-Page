import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { url as accountsUrl } from "./src/account/dexo-account-config.js";

// The original static site shipped a strict CSP via a <meta> tag. We inject the
// same policy into the production build only (the dev server needs eval/HMR, which
// the policy would block).
const CSP =
  "default-src 'self'; " +
  "script-src 'self' 'unsafe-inline'; " +
  "style-src 'self' 'unsafe-inline'; " +
  "font-src 'self'; " +
  "img-src 'self' data: https:; " +
  // the Lyrik demo's songs, and the Supabase project behind accounts and visit counts
  `connect-src 'self' https://lyrik.dexo.games/data/songs.json ${accountsUrl};`;

function injectCspOnBuild(): Plugin {
  return {
    name: "inject-csp-on-build",
    apply: (_config, { command, isSsrBuild }) => command === "build" && !isSsrBuild,
    transformIndexHtml(html) {
      return html.replace(
        "</title>",
        `</title>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}">`,
      );
    },
  };
}

// GitHub Pages serves a custom 404 for unknown paths. Copying the built
// index.html to 404.html lets client-side routes like /photos resolve to the SPA.
function spaFallback(): Plugin {
  return {
    name: "spa-404-fallback",
    apply: (_config, { command, isSsrBuild }) => command === "build" && !isSsrBuild,
    closeBundle() {
      const dist = resolve(__dirname, "dist");
      const index = resolve(dist, "index.html");
      if (existsSync(index)) {
        copyFileSync(index, resolve(dist, "404.html"));
      }
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [react(), injectCspOnBuild(), spaFallback()],
});
