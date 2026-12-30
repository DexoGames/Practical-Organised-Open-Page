import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { App } from "./App";
import { GAMES_DATA } from "./data/games";
import { PROJECTS_DATA } from "./data/projects";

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

/** Tells search engines about everything on the page that can be played or tried. */
function withProjectList(html: string) {
  const items = [...PROJECTS_DATA, ...GAMES_DATA].flatMap(({ title, description, image, links }) => {
    const url = links.play ?? links.demo;
    if (!url) return [];
    return {
      "@type": links.play ? "VideoGame" : "WebApplication",
      name: title,
      description,
      url,
      image: `https://dexo.games${image}`,
      author: { "@id": "https://dexo.games/#dexter" },
    };
  });
  return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (_, open, json, close) => {
    const data = JSON.parse(json);
    data["@graph"].push({
      "@type": "ItemList",
      name: "Games and projects by Dexter Smith",
      itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, item })),
    });
    return open + JSON.stringify(data).replace(/</g, "\\u003c") + close;
  });
}

writeFileSync(new URL("index.html", dist), render("", withProjectList(template)));

// The CV gets a page of its own, so it opens and shares like one.
let cv = replace(template, "Dexter Smith | Software Engineering Portfolio &amp; Dexo Games", "Dexter Smith | CV");
cv = cv.replace(
  /((?:name|property)="(?:og:)?description" content=")[^"]*/g,
  "$1CV of Dexter Smith, MEng Software Engineering student at the University of Southampton: experience, skills, web apps and published indie games.",
);
cv = replace(cv, '<link rel="canonical" href="https://dexo.games/">', '<link rel="canonical" href="https://dexo.games/cv/">');
cv = replace(cv, '<meta property="og:url" content="https://dexo.games/">', '<meta property="og:url" content="https://dexo.games/cv/">');
mkdirSync(new URL("cv/", dist), { recursive: true });
writeFileSync(new URL("cv/index.html", dist), render("/cv", cv));

// So does the dashboard, which search engines are asked to leave alone.
let dashboard = replace(template, "Dexter Smith | Software Engineering Portfolio &amp; Dexo Games", "Dashboard | Dexo Games");
dashboard = dashboard
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
  .replace(/\s*<link rel="canonical"[^>]*>/, '\n    <meta name="robots" content="noindex">')
  .replace(/\s*<meta (?:name|property)="(?:og:|twitter:)?(?:type|site_name|url|title|description|image|image:width|image:height|image:alt|card)"[^>]*>/g, "");
mkdirSync(new URL("dashboard/", dist), { recursive: true });
writeFileSync(new URL("dashboard/index.html", dist), dashboard);
