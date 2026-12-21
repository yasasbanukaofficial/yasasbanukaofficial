// Real glyph metrics (opentype.js) for layout, and per-card woff2 subsets (subset-font) so each
// SVG embeds only the characters it actually draws.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import opentype from "opentype.js";
import subsetFont from "subset-font";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "assets", "fonts");
const KEYS = ["display", "display-semi", "regular", "semibold", "mono"];

// CSS family names used inside the SVGs.
export const FAMILY = { display: "YbDisplay", "display-semi": "YbDisplaySemi", regular: "YbText", semibold: "YbTextSemi", mono: "YbMono" };
// Tracking in em: tight display, airy mono labels.
export const TRACK = { display: -0.032, "display-semi": -0.018, regular: -0.006, semibold: -0.01, mono: 0.07 };

const F = {};
for (const k of KEYS) {
  const woff = readFileSync(join(DIR, `${k}.woff`));
  F[k] = { font: opentype.parse(woff.buffer.slice(woff.byteOffset, woff.byteOffset + woff.byteLength)), woff2: readFileSync(join(DIR, `${k}.woff2`)) };
}

// Legibility floor: small text never renders below these sizes (cards are shown at ~0.9× on GitHub).
export const MIN = { mono: 10.5, regular: 12 };
export const eff = (f, size) => Math.max(size, MIN[f] ?? 0);

export function width(str, f, size) {
  const s = String(str);
  size = eff(f, size);
  return F[f].font.getAdvanceWidth(s, size) + TRACK[f] * size * Math.max(0, [...s].length - 1);
}

// Largest size (≤ max) at which `str` fits in maxW.
export function fit(str, f, max, maxW, min = 9) {
  let s = max;
  while (s > min && width(str, f, s) > maxW) s -= 0.5;
  return s;
}

export function truncate(str, f, size, maxW) {
  let s = String(str);
  if (width(s, f, size) <= maxW) return s;
  while (s.length > 1 && width(`${s}…`, f, size) > maxW) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

// Greedy wrap into ≤ n lines; overflow is folded into an ellipsis on the last line.
export function wrap(str, f, size, maxW, n = 2) {
  const words = String(str).replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let cur = "";
  let i = 0;
  for (; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (!cur || width(next, f, size) <= maxW) { cur = next; continue; }
    if (lines.length === n - 1) break;
    lines.push(cur);
    cur = words[i];
  }
  if (i < words.length) cur = `${cur} ${words.slice(i).join(" ")}`;
  lines.push(cur);
  lines[lines.length - 1] = truncate(lines[lines.length - 1], f, size, maxW);
  return lines;
}

// @font-face rules for the families a card uses, subset to its characters.
export async function fontFaces(chars, families) {
  const set = `${chars}0123456789…`;
  const out = [];
  for (const k of KEYS) {
    if (!families.has(FAMILY[k])) continue;
    const sub = await subsetFont(F[k].woff2, set, { targetFormat: "woff2" });
    out.push(`@font-face{font-family:${FAMILY[k]};src:url(data:font/woff2;base64,${sub.toString("base64")}) format("woff2")}`);
  }
  return out.join("");
}
