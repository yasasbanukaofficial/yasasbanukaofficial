// Tech-stack icons. Prefers skillicons.dev (fetched once, sanitised, cached in assets/icons/skill/),
// and draws a matching 256×256 tile from a Simple Icons glyph for anything skillicons lacks.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ICONS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "icons");
const CACHE = join(ICONS, "skill");
const BRANDS = JSON.parse(readFileSync(join(ICONS, "brands.json"), "utf8"));
const TILE_BG = { dark: "#242938", light: "#F4F2ED" };

const paths = (file) => [...readFileSync(file, "utf8").matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
export const socialPaths = (id) => (existsSync(join(ICONS, `social-${id}.svg`)) ? paths(join(ICONS, `social-${id}.svg`)) : []);

function sanitize(raw, id) {
  const m = raw.match(/<g transform="translate\(0, 0\)">\s*([\s\S]*?)\s*<\/g>\s*<\/svg>\s*$/);
  const inner = m?.[1] ?? "";
  if (!inner.startsWith("<svg") || /<script|<image|<foreignObject|\son\w+=|href="http/i.test(inner)) return null;
  // namespace ids so several icons can live in one SVG
  return inner.replace(/id="([^"]+)"/g, `id="${id}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#${id}-$1)`).replace(/href="#([^"]+)"/g, `href="#${id}-$1"`);
}

function fallbackTile(id, theme) {
  const file = join(ICONS, `${id}.svg`);
  if (!existsSync(file)) return null;
  const bg = TILE_BG[theme];
  let color = `#${BRANDS[id]?.hex ?? "888888"}`;
  // near-black brands vanish on the dark tile, near-white ones on the light tile
  const lum = parseInt(color.slice(1, 3), 16) * 0.299 + parseInt(color.slice(3, 5), 16) * 0.587 + parseInt(color.slice(5, 7), 16) * 0.114;
  if (theme === "dark" && lum < 70) color = "#F4F2ED";
  if (theme === "light" && lum > 215) color = "#0E1A2B";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" rx="60" fill="${bg}"/><g transform="translate(50 50) scale(6.5)">${paths(file).map((d) => `<path d="${d}" fill="${color}"/>`).join("")}</g></svg>`;
}

export async function loadStackIcons(ids, { offline = false } = {}) {
  mkdirSync(CACHE, { recursive: true });
  const out = {};
  for (const id of ids) {
    out[id] = {};
    for (const theme of ["light", "dark"]) {
      const cached = join(CACHE, `${id}-${theme}.svg`);
      let svg = existsSync(cached) ? readFileSync(cached, "utf8") : null;
      if (!svg && !offline) {
        try {
          const res = await fetch(`https://skillicons.dev/icons?i=${id}&theme=${theme}`);
          svg = res.ok ? sanitize(await res.text(), id) : null;
        } catch { svg = null; }
        if (svg) writeFileSync(cached, svg);
      }
      out[id][theme] = svg ?? fallbackTile(id, theme);
    }
    if (!out[id].light) { console.warn(`no icon for "${id}", skipping`); delete out[id]; }
  }
  return out;
}
