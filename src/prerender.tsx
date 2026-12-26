import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { App } from "./App";

const dist = new URL("../dist/", import.meta.url);
const template = readFileSync(new URL("index.html", dist), "utf8");

function replace(html: string, from: string, to: string) {
  if (!html.includes(from)) throw new Error(`Could not find ${from} in the built HTML.`);
  return html.split(from).join(to);
}

function render(path: string, html: string) {
  const page = renderToString(
    <StaticRouter location={path || "/"}>
      <App />
    </StaticRouter>,
  );
  return replace(html, '<div id="root"></div>', `<div id="root" data-path="${path}">${page}</div>`);
}

writeFileSync(new URL("index.html", dist), render("", template));

// The CV gets a page of its own, so it opens and shares like one.
let cv = replace(template, "Dexter Smith | Software Engineering Portfolio", "Dexter Smith | CV");
cv = replace(cv, '<link rel="canonical" href="https://www.dexo.games/">', '<link rel="canonical" href="https://www.dexo.games/cv/">');
cv = replace(cv, '<meta property="og:url" content="https://www.dexo.games/">', '<meta property="og:url" content="https://www.dexo.games/cv/">');
mkdirSync(new URL("cv/", dist), { recursive: true });
writeFileSync(new URL("cv/index.html", dist), render("/cv", cv));
