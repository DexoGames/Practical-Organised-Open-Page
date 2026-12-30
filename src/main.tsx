import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { countPortfolio } from "./lib/counting";
import "./styles/globals.css";

countPortfolio();

// On localhost, Google and Discord send people back to the home page. This finishes signing in, then returns to the dashboard.
if (/[?&#](code|error)=/.test(location.search + location.hash) && sessionStorage.getItem("dexo:return")) {
  void import("./account/dexo-account.js").then((m) => m.onUser(() => {}));
}

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <App />
    </BrowserRouter>
  </StrictMode>
);

// The home page and the CV arrive already rendered, marked with whose page it is. See prerender.tsx.
if (root.dataset.path === window.location.pathname.replace(/\/$/, "")) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
