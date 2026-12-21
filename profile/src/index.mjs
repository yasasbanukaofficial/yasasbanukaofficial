#!/usr/bin/env node
// fetch → render every tile (light/dark) → write ../README.md from templates/README.md
//   node src/index.mjs            fetch live data, then render
//   node src/index.mjs --offline  render from data/stats.json only
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { THEMES, SLOT } from "./render/theme.mjs";
import { card } from "./render/svg.mjs";
import { collect } from "./fetch.mjs";
import { loadStackIcons } from "./icons.mjs";
import * as L from "./cards/loud.mjs";
import * as C from "./cards/calm.mjs";
import { slug } from "./cards/kit.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist", "cards");
const SNAP = join(ROOT, "data", "stats.json");
const BUDGET = 150 * 1024;
const OFFLINE = process.argv.includes("--offline");
// --local writes a README that points at dist/cards (for previewing before cards are published).

const p = JSON.parse(readFileSync(join(ROOT, "data", "profile.json"), "utf8"));
const prev = existsSync(SNAP) ? JSON.parse(readFileSync(SNAP, "utf8")) : null;
let s = prev;
if (!OFFLINE) {
  try {
    s = await collect(p, prev ?? {});
    writeFileSync(SNAP, `${JSON.stringify(s, null, 2)}\n`);
  } catch (e) {
    if (!prev) throw e;
    console.warn(`fetch failed (${e.message}); rendering from the last snapshot`);
  }
}
if (!s) throw new Error("no data: run without --offline first");

const icons = await loadStackIcons([...new Set(p.stack.flatMap((g) => g.icons))], { offline: OFFLINE });

// Tile registry, in README order. `group` is what the template places; `draw(theme)` returns a card spec.
const tiles = [
  { key: "hero", href: p.website, alt: `${p.name}, ${p.headline}`, draw: () => L.hero(p) },
  { key: "stars", href: `https://github.com/${p.handle}?tab=repositories&sort=stargazers`, alt: "GitHub stars earned", draw: C.stars(p, s) },
  { key: "stats", group: "numbers", slot: "half", href: `https://github.com/${p.handle}`, alt: "GitHub contribution stats", draw: () => L.stats(s) },
  { key: "activity", group: "numbers", slot: "half", href: `https://github.com/${p.handle}`, alt: "Contribution streak and activity", draw: () => L.activity(s) },
  { key: "languages", href: `https://github.com/${p.handle}?tab=repositories`, alt: "Top languages", draw: () => L.languages(s) },
  { key: "years", group: "history", slot: "half", href: `https://github.com/${p.handle}`, alt: "Contributions per year", draw: () => L.years(s) },
  { key: "oss", group: "history", slot: "half", href: `https://github.com/pulls?q=is%3Apr+author%3A${p.handle}+is%3Apublic`, alt: "Open source pull requests", draw: () => L.oss(s) },
  { key: "lab", alt: `${p.lab.title} ${p.lab.subtitle}`, draw: () => L.lab(p) },
  { key: "now", href: `https://github.com/${p.handle}?tab=repositories&sort=updated`, alt: "What I'm doing now", draw: C.now(p, s) },
  { key: "experience", group: "career", slot: "half", href: "https://www.linkedin.com/in/yasasbanukagunasena/details/experience/", alt: `Experience: ${p.experience[0].role} at ${p.experience[0].company}`, draw: C.experience(p, s) },
  { key: "education", group: "career", slot: "half", href: p.cv, alt: `Education: ${p.education[0].program}`, draw: C.education(p) },
  ...p.pillars.map((pl) => ({ key: `pillar-${pl.group}`, group: "pillars", slot: "third", alt: `${pl.kicker}: ${pl.title}`, draw: C.pillar(pl) })),
  { key: "h-projects", alt: "Featured projects", draw: C.header("Featured projects", `${p.projects.length} picks · click a card to open it`, "projects") },
  ...p.projects.map((pr, i) => ({ key: `project-${slug(pr.repo)}`, group: "projects", slot: "third", href: pr.url ?? `https://github.com/${p.handle}/${pr.repo}`, alt: `${pr.name}: ${pr.description}`, draw: C.project(pr, i, s.projects?.[pr.repo]) })),
  { key: "packages", href: `https://www.npmjs.com/~${p.npmUser}`, alt: "Published packages", draw: C.packages(s) },
  ...(s.recentRepos?.length ? [
    { key: "h-shipped", href: `https://github.com/${p.handle}?tab=repositories&sort=updated`, alt: "Recently shipped", draw: C.header("Recently shipped", "latest pushes · public repos", "shipped") },
    // Fixed slots with stable keys/links: the cards change daily (in the gist) but README.md doesn't,
    // so the refresh never has to commit here.
    ...s.recentRepos.slice(0, 6).map((r, i) => ({ key: `repo-${i + 1}`, group: "shipped", slot: "third", href: `https://github.com/${p.handle}?tab=repositories&sort=updated`, alt: `Recently shipped repository ${i + 1}`, draw: C.repo(r) })),
  ] : []),
  ...(s.posts?.length ? [
    { key: "h-writing", href: `https://medium.com/@${p.medium}`, alt: "Latest writing", draw: C.header("Latest writing", `medium.com/@${p.medium}`, "writing") },
    ...s.posts.slice(0, 4).map((po, i) => ({ key: `post-${i + 1}`, group: "writing", slot: "half", href: `https://medium.com/@${p.medium}`, alt: `Latest Medium post ${i + 1}`, draw: C.post(po) })),
  ] : []),
  { key: "stack", alt: `Tech stack: ${p.stack.flatMap((g) => g.icons).join(", ")}`, draw: C.stack(p.stack, icons) },
  { key: "footer", href: p.footer.cta[0].url, alt: `${p.footer.line1} ${p.footer.line2}`, draw: () => L.footer(p) },
  // One closing set of link buttons under the footer (4 per row, or 3 if the count divides by 3).
  ...p.footer.cta.map((c) => {
    const slot = p.footer.cta.length % 4 === 0 ? "quarter" : "third";
    return { key: `cta-${c.id}`, group: "cta", slot, href: c.url, alt: c.label, draw: () => L.cta(c, slot) };
  }),
];

mkdirSync(OUT, { recursive: true });
const written = new Set();
for (const tile of tiles) {
  tile.slot ??= "full";
  const out = {};
  for (const t of Object.values(THEMES)) out[t.name] = await card(tile.draw(t));
  tile.themed = out.light !== out.dark;
  const files = tile.themed ? { [`${tile.key}-light.svg`]: out.light, [`${tile.key}-dark.svg`]: out.dark } : { [`${tile.key}.svg`]: out.light };
  for (const [f, svg] of Object.entries(files)) {
    const kb = Buffer.byteLength(svg);
    if (kb > BUDGET) throw new Error(`${f} is ${(kb / 1024).toFixed(0)} KB, over the 150 KB budget`);
    writeFileSync(join(OUT, f), svg);
    written.add(f);
  }
}
for (const f of readdirSync(OUT)) if (!written.has(f)) rmSync(join(OUT, f)); // drop stale tiles

// README: <!-- tiles: X --> expands to every tile in group/key X. No whitespace between images,
// because GitHub lays them out inline and a space would break rows that sum to 100%.
const attr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const pct = (slot) => `${+((SLOT[slot] / SLOT.full) * 100).toFixed(2)}%`;
// Cards are served from a secret gist (p.cardsBase) so the daily refresh never pushes to this repo.
const base = process.argv.includes("--local") || !p.cardsBase ? "profile/dist/cards" : p.cardsBase;
const html = (tile) => {
  const w = pct(tile.slot), alt = attr(tile.alt);
  const img = tile.themed
    ? `<picture><source media="(prefers-color-scheme: dark)" srcset="${base}/${tile.key}-dark.svg"><img src="${base}/${tile.key}-light.svg" width="${w}" alt="${alt}"></picture>`
    : `<img src="${base}/${tile.key}.svg" width="${w}" alt="${alt}">`;
  return tile.href ? `<a href="${attr(tile.href)}">${img}</a>` : img;
};
const used = new Set();
let readme = readFileSync(join(ROOT, "templates", "README.md"), "utf8").replace(/<!-- tiles: ([\w-]+) -->/g, (_, name) => {
  const g = tiles.filter((t) => (t.group ?? t.key) === name);
  g.forEach((t) => used.add(t));
  return g.map(html).join("");
});
const orphans = tiles.filter((t) => !used.has(t));
if (orphans.length) throw new Error(`tiles missing from templates/README.md: ${orphans.map((t) => t.key).join(", ")}`);
readme = readme.replace(/\{\{handle\}\}/g, p.handle);
writeFileSync(join(ROOT, "..", "README.md"), readme);
console.log(`${written.size} SVGs, ${tiles.length} tiles → README.md`);
