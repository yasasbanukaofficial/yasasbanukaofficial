// SVG primitives: text, squircles, pills, one-shot CSS motion, odometer numbers, decorative shapes,
// and the card shell. Output is deterministic and self-contained (no external URLs).
import { FAMILY, TRACK, width, fontFaces, eff } from "./fonts.mjs";
import { R, GUT } from "./theme.mjs";

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const fmt = (n) => Number(n ?? 0).toLocaleString("en-US");
const n = (v) => Math.round(v * 100) / 100;

// ---------- per-card state
let step = 0, ids = 0;
const reset = () => { step = 0; ids = 0; };
export const uid = (p) => `${p}${++ids}`;

// ---------- text
export function text(x, y, str, { f = "regular", size = 14, fill, anchor, opacity, extra = "" } = {}) {
  size = eff(f, size);
  return `<text x="${n(x)}" y="${n(y)}" font-family="${FAMILY[f]}" font-size="${size}" letter-spacing="${n(TRACK[f] * size)}" fill="${fill}"${
    anchor ? ` text-anchor="${anchor}"` : ""}${opacity != null ? ` fill-opacity="${opacity}"` : ""}${extra}>${esc(str)}</text>`;
}
export const label = (x, y, str, o = {}) => text(x, y, String(str).toUpperCase(), { f: "mono", size: 11, ...o });

// ---------- smooth-corner rectangle. Each corner is one cubic that starts 1.28·r from the
// corner with handles pulled in close, so curvature ramps up gradually instead of a circular arc.
export function sqPath(x, y, w, h, r) {
  if (r >= Math.min(w, h) / 2 - 0.01) {
    const c = Math.min(w, h) / 2;
    return w >= h
      ? `M${n(x + c)} ${n(y)}H${n(x + w - c)}A${n(c)} ${n(c)} 0 0 1 ${n(x + w - c)} ${n(y + h)}H${n(x + c)}A${n(c)} ${n(c)} 0 0 1 ${n(x + c)} ${n(y)}Z`
      : `M${n(x)} ${n(y + c)}A${n(c)} ${n(c)} 0 0 1 ${n(x + w)} ${n(y + c)}V${n(y + h - c)}A${n(c)} ${n(c)} 0 0 1 ${n(x)} ${n(y + h - c)}Z`;
  }
  const p = Math.min(r * 1.28, w / 2, h / 2), k = p * 0.16, X = x + w, Y = y + h;
  return `M${n(x + p)} ${n(y)}H${n(X - p)}C${n(X - k)} ${n(y)} ${n(X)} ${n(y + k)} ${n(X)} ${n(y + p)}` +
    `V${n(Y - p)}C${n(X)} ${n(Y - k)} ${n(X - k)} ${n(Y)} ${n(X - p)} ${n(Y)}` +
    `H${n(x + p)}C${n(x + k)} ${n(Y)} ${n(x)} ${n(Y - k)} ${n(x)} ${n(Y - p)}` +
    `V${n(y + p)}C${n(x)} ${n(y + k)} ${n(x + k)} ${n(y)} ${n(x + p)} ${n(y)}Z`;
}
export function sq(x, y, w, h, { r = R.tile, fill = "none", stroke, sw = 1, opacity, extra = "" } = {}) {
  const rr = r === "pill" ? h / 2 : r;
  return `<path d="${sqPath(x, y, w, h, rr)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ""}${opacity != null ? ` fill-opacity="${opacity}"` : ""}${extra}/>`;
}
export const cell = (x, y, s, fill, o) => `<rect x="${n(x)}" y="${n(y)}" width="${n(s)}" height="${n(s)}" rx="${R.cell}" fill="${fill}"${o != null && o < 1 ? ` fill-opacity="${n(o)}"` : ""}/>`;

export function pill(x, y, str, { fill, color, stroke, f = "mono", size = 10.5, h = 24, upper = true, padX = 11 } = {}) {
  const s = upper ? String(str).toUpperCase() : String(str);
  const w = width(s, f, size) + padX * 2;
  return { w, markup: sq(x, y, w, h, { r: "pill", fill, stroke }) + text(x + padX, y + h / 2 + size * 0.36, s, { f, size, fill: color }) };
}

// ↗ in a capsule: the cue that a tile links somewhere.
export function arrow(x, y, { fill, color, s = 28 }) {
  const c = s / 2, a = s * 0.17;
  return sq(x, y, s, s, { r: "pill", fill }) +
    `<path d="M${n(x + c - a)} ${n(y + c + a)}L${n(x + c + a)} ${n(y + c - a)}M${n(x + c - a * 0.55)} ${n(y + c - a)}H${n(x + c + a)}V${n(y + c + a * 0.55)}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
}
export const glyph = (d, x, y, s, fill) => `<path transform="translate(${n(x)} ${n(y)}) scale(${n(s / 24)})" d="${d}" fill="${fill}"/>`;
export const star = (x, y, fill, s = 11) => `<path transform="translate(${n(x)} ${n(y)}) scale(${n(s / 24)})" d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z" fill="${fill}"/>`;

// ---------- motion (CSS, plays once; reduced-motion users get the final frame)
// Staggered entrance: outer <g> positions, inner <g> animates, so transforms never collide.
export function enter(content, kind = "in", tx = 0, ty = 0, extra = 0) {
  const d = (step++ * 0.055 + extra).toFixed(2);
  const g = `<g class="${kind}" style="animation-delay:${d}s">${content}</g>`;
  return tx || ty ? `<g transform="translate(${n(tx)} ${n(ty)})">${g}</g>` : g;
}
export const at = (content, kind, delay) => `<g class="${kind}" style="animation-delay:${delay.toFixed(2)}s">${content}</g>`;
export const clock = () => step * 0.055;

// Odometer: each digit is a 0–9 strip clipped to one glyph box. The strip sits at its final
// position; the animation only supplies the starting offset, so the static frame is correct.
export function odometer(x, y, str, { f = "display", size, fill, anchor, delay = 0.2, stagger = 0.06 } = {}) {
  const s = String(str), total = width(s, f, size), ls = TRACK[f] * size;
  let cx = anchor === "end" ? x - total : anchor === "middle" ? x - total / 2 : x;
  const L = size * 1.2, cid = uid("od");
  let out = `<clipPath id="${cid}"><rect x="${n(cx - size * 0.1)}" y="${n(y - size * 0.86)}" width="${n(total + size * 0.2)}" height="${n(size * 1.08)}"/></clipPath><g clip-path="url(#${cid})">`;
  let di = 0;
  for (const ch of s) {
    const cw = width(ch, f, size) + ls;
    if (/\d/.test(ch)) {
      const d = Number(ch);
      let strip = "";
      for (let k = 0; k <= 9; k++) strip += text(cx + (cw - ls) / 2, y + (k - d) * L, k, { f, size, fill, anchor: "middle" });
      out += `<g class="ro" style="--o:${n(d * L)}px;animation-delay:${(delay + di++ * stagger).toFixed(2)}s">${strip}</g>`;
    } else out += text(cx, y, ch, { f, size, fill });
    cx += cw;
  }
  return `${out}</g>`;
}

// Progress ring drawn clockwise from 12 o'clock.
export function ring(cx, cy, r, pct, { color, track, sw = 10, delay = 0.35 } = {}) {
  const p = Math.max(0, Math.min(1, pct));
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${track}" stroke-width="${sw}"/>` +
    `<g transform="rotate(-90 ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" pathLength="1" stroke-dasharray="${n(p)} 1" class="rg" style="--p:${n(p)};animation-delay:${delay.toFixed(2)}s"/></g>`;
}

// ---------- decorative shapes
export const shapes = {
  blob(cx, cy, r, color, o = 0.55) {
    const id = uid("bl");
    return `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${n(r * 0.42)}"/></filter><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${color}" fill-opacity="${o}" filter="url(#${id})"/>`;
  },
  circle: (cx, cy, r, color, o = 1) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${color}"${o < 1 ? ` fill-opacity="${o}"` : ""}/>`,
  rings(cx, cy, r, color, count = 4, gap = 14, sw = 1.4, o = 0.35) {
    let s = "";
    for (let i = 0; i < count; i++) s += `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r + i * gap)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-opacity="${o}"/>`;
    return s;
  },
  wedge(cx, cy, r, color, from = 180, to = 270) {
    const pt = (a) => `${n(cx + r * Math.cos((a * Math.PI) / 180))} ${n(cy + r * Math.sin((a * Math.PI) / 180))}`;
    return `<path d="M${n(cx)} ${n(cy)}L${pt(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${pt(to)}Z" fill="${color}"/>`;
  },
  sparkle(cx, cy, r, color) {
    const k = r * 0.2;
    return `<path d="M${n(cx)} ${n(cy - r)}C${n(cx + k)} ${n(cy - k)} ${n(cx + k)} ${n(cy - k)} ${n(cx + r)} ${n(cy)}C${n(cx + k)} ${n(cy + k)} ${n(cx + k)} ${n(cy + k)} ${n(cx)} ${n(cy + r)}C${n(cx - k)} ${n(cy + k)} ${n(cx - k)} ${n(cy + k)} ${n(cx - r)} ${n(cy)}C${n(cx - k)} ${n(cy - k)} ${n(cx - k)} ${n(cy - k)} ${n(cx)} ${n(cy - r)}Z" fill="${color}"/>`;
  },
  burst(cx, cy, r, color, spokes = 6, sw = 5) {
    let d = "";
    for (let i = 0; i < spokes; i++) {
      const a = (i * Math.PI) / spokes;
      d += `M${n(cx - r * Math.cos(a))} ${n(cy - r * Math.sin(a))}L${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
  },
  squiggle(x, y, w, amp, color, waves = 5, sw = 4, o = 1) {
    const st = w / (waves * 2);
    let d = `M${n(x)} ${n(y)}`;
    for (let i = 0; i < waves * 2; i++) d += `q${n(st / 2)} ${n(i % 2 ? amp : -amp)} ${n(st)} 0`;
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${o < 1 ? ` stroke-opacity="${o}"` : ""}/>`;
  },
  dots(x, y, cols, rows, gap, color, r = 2, o = 0.5) {
    let d = "";
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) d += `M${n(x + i * gap)} ${n(y + j * gap)}h0`;
    return `<path d="${d}" stroke="${color}" stroke-width="${r * 2}" stroke-linecap="round" stroke-opacity="${o}"/>`;
  },
  capsule: (cx, cy, w, h, angle, color) => `<g transform="rotate(${angle} ${n(cx)} ${n(cy)})">${sq(cx - w / 2, cy - h / 2, w, h, { r: "pill", fill: color })}</g>`,
  block: (cx, cy, s, angle, color, r = R.tile + 6) => `<g transform="rotate(${angle} ${n(cx)} ${n(cy)})">${sq(cx - s / 2, cy - s / 2, s, s, { r, fill: color })}</g>`,
  grain(w, h, o = 0.06) {
    const id = uid("gr");
    return `<filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.25 -0.28"/></filter><rect width="${w}" height="${h}" filter="url(#${id})" opacity="${o}"/>`;
  },
};
// Decorative shape with an entrance and an optional slow idle float.
export const deco = (content, kind = "pp", delay = 0, float = false) =>
  `<g class="${kind}" style="animation-delay:${delay.toFixed(2)}s">${float ? `<g class="fl" style="animation-delay:${(delay + 1).toFixed(2)}s">${content}</g>` : content}</g>`;

const CSS = `.in{animation:in .7s cubic-bezier(.2,.8,.2,1) both}.fd{animation:fd .8s ease-out both}
.pp{transform-box:fill-box;transform-origin:center;animation:pp .7s cubic-bezier(.3,1.4,.5,1) both}
.sp{transform-box:fill-box;transform-origin:center;animation:sp .9s cubic-bezier(.2,.8,.2,1) both}
.dr{animation:dr .9s cubic-bezier(.2,.8,.2,1) both}
.gr{transform-box:fill-box;transform-origin:bottom;animation:gr .8s cubic-bezier(.2,.8,.2,1) both}
.sw{transform-box:fill-box;transform-origin:left;animation:sw .9s cubic-bezier(.2,.8,.2,1) both}
.ro{animation:ro 1s cubic-bezier(.16,1,.3,1) both}.ln{animation:ln 1.1s cubic-bezier(.45,0,.2,1) both}
.rg{animation:rg 1s cubic-bezier(.2,.8,.2,1) both}.fl{animation:fl 7s ease-in-out infinite alternate}
.pl{transform-box:fill-box;transform-origin:center;animation:pl 2.4s ease-out infinite}.sh{animation:sh 1.2s cubic-bezier(.4,0,.2,1) both}
@keyframes in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes fd{from{opacity:0}to{opacity:1}}
@keyframes pp{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}@keyframes sp{from{opacity:0;transform:rotate(-40deg) scale(.6)}to{opacity:1;transform:none}}
@keyframes dr{from{opacity:0;transform:translate(24px,-16px)}to{opacity:1;transform:none}}@keyframes gr{from{transform:scaleY(0)}to{transform:none}}
@keyframes sw{from{transform:scaleX(0)}to{transform:none}}@keyframes ro{from{transform:translateY(var(--o))}to{transform:none}}
@keyframes ln{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes rg{from{stroke-dashoffset:var(--p)}to{stroke-dashoffset:0}}
@keyframes fl{from{transform:translate(0,0)}to{transform:translate(6px,-8px)}}@keyframes pl{0%{opacity:.6;transform:scale(1)}70%,100%{opacity:0;transform:scale(2.6)}}
@keyframes sh{from{transform:translateX(0)}to{transform:translateX(var(--to))}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// Assemble a card: transparent gutter, squircle body, clipped decor layer, subset fonts.
export async function card({ w, h, body, title, bg, stroke, decor = "", r = R.card }) {
  const Wt = w + GUT * 2, Ht = h + GUT * 2;
  const all = body + decor;
  const fams = new Set([...all.matchAll(/font-family="([^"]+)"/g)].map((m) => m[1]));
  const chars = unesc([...all.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(""));
  const faces = await fontFaces(chars, fams);
  const shape = sqPath(0, 0, w, h, r);
  reset();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Wt}" height="${Ht}" viewBox="0 0 ${Wt} ${Ht}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${faces}${CSS}</style><defs><clipPath id="cardclip"><path d="${shape}"/></clipPath></defs><g transform="translate(${GUT} ${GUT})"><path d="${shape}" fill="${bg}"${stroke ? ` stroke="${stroke}" stroke-width="1"` : ""}/><g clip-path="url(#cardclip)">${decor}</g>${body}</g></svg>`;
}
