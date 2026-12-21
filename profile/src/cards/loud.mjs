// LOUD cards: one saturated signature colour each, identical in light and dark mode.
// Layout rule: every card uses PAD[slot] as its single inset. Eyebrow baseline = P + 11,
// last baseline = h − P, tile grids and charts span exactly P … w − P.
import { readFileSync } from "node:fs";
import { text, label, sq, pill, enter, at, odometer, ring, cell, shapes, deco, arrow, uid, fmt, sqPath } from "../render/svg.mjs";
import { width, fit, truncate, wrap } from "../render/fonts.mjs";
import { LOUD, PAL, R, W, PAD } from "../render/theme.mjs";
import { persona, ctaIcon } from "./kit.mjs";

const PORTRAIT = readFileSync(new URL("../../assets/img/portrait.png", import.meta.url)).toString("base64");
export const ROW_H = 540; // stats + activity share a row
export const HIST_H = 360; // years + oss share a row
const EB = 11; // eyebrow baseline offset from P

// ------------------------------------------------------------------ hero
export function hero(p) {
  const C = LOUD.hero, w = W.full, h = 440, P = PAD.hero, textW = 480;
  let b = enter(label(P, P + EB, `github.com/${p.handle}`, { fill: C.accent }));

  const [first, last] = p.display;
  const size = Math.min(fit(first, "display", 86, textW), fit(last, "display", 86, textW));
  const y1 = P + 34 + size * 0.74, y2 = y1 + size * 0.94;
  b += enter(text(P - 3, y1, first, { f: "display", size, fill: C.fg }));
  const lastT = text(P - 3, y2, last, { f: "display", size, fill: C.accent });
  const lw = width(last, "display", size), cid = uid("nm");
  b += enter(lastT +
    `<linearGradient id="${cid}g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="${cid}">${lastT}</clipPath><g clip-path="url(#${cid})"><rect class="sh" style="--to:${Math.round(lw + 280)}px;animation-delay:1s" x="${P - 190}" y="${y2 - size}" width="150" height="${size * 1.2}" fill="url(#${cid}g)" transform="skewX(-18)"/></g>`);

  let y = y2 + 46;
  b += enter(text(P, y, p.headline, { f: "display-semi", size: 25, fill: C.fg }));
  y += 28;
  const tl = wrap(p.tagline, "regular", 15, textW, 2);
  tl.forEach((l, i) => (b += enter(text(P, y + i * 21, l, { size: 15, fill: C.sub }))));
  y += (tl.length - 1) * 21 + 22;
  const rp = pill(0, 0, p.heroRole, { f: "semibold", size: 12.5, h: 30, upper: false, padX: 14, fill: "#1B2B42", color: C.fg, stroke: "#2E4260" });
  b += enter(rp.markup, "in", P, y);

  // meta line on the bottom margin
  const metaY = h - P;
  let x = P;
  [p.location, p.website.replace(/^https?:\/\/(www\.)?/, ""), p.email].forEach((it, i) => {
    if (i) { b += enter(`<circle cx="${x + 7}" cy="${metaY - 4}" r="2.2" fill="${C.accent}"/>`, "fd"); x += 22; }
    b += enter(text(x, metaY, it, { f: "mono", size: 12, fill: C.sub }), "fd");
    x += width(it, "mono", 12) + 6;
  });

  // availability pill: top-right, vertically centred on the eyebrow
  const avW = width(p.availability.toUpperCase(), "mono", 10.5) + 44, avY = P + EB - 4 - 14;
  b += enter(sq(0, 0, avW, 28, { r: "pill", fill: PAL.teal }) + `<circle cx="16" cy="14" r="4" fill="${PAL.ink}"/><circle class="pl" style="animation-delay:1.2s" cx="16" cy="14" r="4" fill="${PAL.ink}"/>` + label(28, 18, p.availability, { fill: PAL.ink, size: 10.5 }), "pp", w - P - avW, avY, 0.3);

  // portrait: framed squircle, tilted, offset shadow; right edge on the P margin
  const ps = 232, px = w - P - ps - 14, py = 100, pid = uid("pt"), frame = sqPath(px, py, ps, ps, R.card);
  b += deco(`<g transform="rotate(4 ${px + ps / 2} ${py + ps / 2})"><path d="${sqPath(px + 10, py + 12, ps, ps, R.card)}" fill="${PAL.coral}"/><clipPath id="${pid}"><path d="${frame}"/></clipPath><image x="${px}" y="${py}" width="${ps}" height="${ps}" clip-path="url(#${pid})" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${PORTRAIT}"/><path d="${frame}" fill="none" stroke="${PAL.paper}" stroke-width="3"/></g>`, "pp", 0.35);

  const decor =
    deco(shapes.blob(w - 170, 150, 170, PAL.navy, 0.9), "fd", 0) +
    deco(shapes.rings(w - 150, 216, 150, PAL.paper, 3, 18, 1.2, 0.14), "fd", 0.4) +
    deco(shapes.block(w - 300, 322, 68, -16, PAL.teal), "sp", 0.25) +
    deco(shapes.wedge(w, h, 150, PAL.sand, 180, 270), "dr", 0.35) +
    deco(shapes.sparkle(w - 296, 118, 22, PAL.sand), "sp", 0.6, true) +
    shapes.grain(w, h, 0.07);
  return { w, h, body: b, decor, bg: C.bg, title: `${p.name}, ${p.headline}` };
}

// ------------------------------------------------------------------ stats
export function stats(s) {
  const C = LOUD.stats, w = W.half, h = ROW_H, P = PAD.half, a = s.allTime;
  let b = enter(label(P, P + EB, `GitHub · since ${s.createdAt.slice(0, 4)}`, { fill: C.sub }));
  const num = fmt(a.contributions), size = fit(num, "display", 112, w - P * 2 - 40);
  const ny = P + 26 + size * 0.74;
  b += enter(odometer(P - 4, ny, num, { size, fill: C.fg, delay: 0.25 }));
  let y = ny + 32;
  b += enter(text(P, y, "contributions, all time", { f: "display-semi", size: 22, fill: C.fg }));
  y += 24;
  b += enter(text(P, y, `+${fmt(s.recent.contributions)} in the last 12 months`, { f: "mono", size: 12, fill: C.sub }));

  // 2×3 tiles flush with the P margins, bottom on h − P
  const G = 10, th = 86, tw = (w - P * 2 - G * 2) / 3, gy = h - P - th * 2 - G;
  // monthly bars between the caption and the tiles
  const months = s.monthly, mx = Math.max(...months.map((m) => m[1]), 1);
  const cy0 = y + 24, chH = gy - 34 - cy0, bg = 6, bw = (w - P * 2 - 11 * bg) / 12;
  months.forEach(([m, v], i) => {
    const bh = Math.max(4, (v / mx) * chH), peak = v === mx, bx = P + i * (bw + bg);
    b += at(sq(bx, cy0 + chH - bh, bw, bh, { r: Math.min(R.chip, bw / 2), fill: peak ? PAL.paper : PAL.ink, opacity: peak ? 1 : 0.2 }), "gr", 0.55 + i * 0.04);
    b += text(bx + bw / 2, cy0 + chH + 16, "JFMAMJJASOND"[Number(m.slice(5)) - 1], { f: "mono", size: 9, fill: peak ? C.fg : C.sub, anchor: "middle" });
  });
  const items = [["Commits", a.commits], ["Pull requests", a.prs], ["Stars earned", s.stars], ["Public repos", s.publicRepos], ["Followers", s.followers], ["Active days", s.recent.activeDays]];
  items.forEach(([lab, v], i) => {
    const cx = P + (i % 3) * (tw + G), cy = gy + Math.floor(i / 3) * (th + G);
    let c = sq(0, 0, tw, th, { fill: PAL.ink, opacity: 0.1 });
    c += label(14, 25, lab, { fill: C.sub, size: 9.5 });
    c += odometer(13, th - 18, fmt(v), { size: fit(fmt(v), "display", 30, tw - 26), fill: C.fg, delay: 0.5 + i * 0.06 });
    b += enter(c, "in", cx, cy);
  });
  const decor =
    deco(shapes.blob(w - 30, 50, 130, PAL.sand, 0.6), "fd", 0) +
    deco(shapes.rings(w - 30, 40, 40, PAL.ink, 5, 18, 1.3, 0.16), "sp", 0.15) +
    deco(shapes.sparkle(w - P - 20, ny - 30, 20, PAL.paper), "sp", 0.5, true) +
    shapes.grain(w, h, 0.07);
  return { w, h, body: b, decor, bg: C.bg, title: `GitHub stats: ${num} contributions all time` };
}

// ------------------------------------------------------------------ activity / streak
export function activity(s) {
  const C = LOUD.activity, w = W.half, h = ROW_H, P = PAD.half;
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let b = enter(label(P, P + EB, "Streak · last 12 months", { fill: C.sub }));
  const n = String(s.streak.longest), size = 140, base = P + 26 + size * 0.74;
  b += enter(odometer(P - 6, base, n, { size, fill: C.fg, delay: 0.25 }));
  const nw = width(n, "display", size);
  b += enter(text(P + nw + 8, base - 46, "days", { f: "display", size: 30, fill: C.fg }));
  b += enter(text(P + nw + 8, base - 20, "in a row.", { f: "display-semi", size: 20, fill: C.sub }));

  const pct = s.recent.activeDays / 365, rr = 42, rcx = w - P - rr - 5, rcy = P + 62;
  b += enter(ring(rcx, rcy, rr, pct, { color: PAL.ink, track: "#6DB9BD", sw: 10, delay: 0.45 }) +
    text(rcx, rcy + 7, `${Math.round(pct * 100)}%`, { f: "display", size: 21, fill: C.fg, anchor: "middle" }) +
    label(rcx, rcy + rr + 22, "days active", { fill: C.sub, size: 9.5, anchor: "middle" }), "pp");

  // personality sticker
  let y = base + 26;
  const pe = persona(s), pw = width(pe.label, "display", 24) + 36;
  b += enter(sq(0, 0, pw, 44, { r: "pill", fill: PAL.ink }) + text(18, 30, pe.label, { f: "display", size: 24, fill: C.bg }), "sp", P, y);
  const tx = P + pw + 14;
  b += enter(label(tx, y + 14, "coding personality", { fill: C.sub, size: 9.5 }), "fd");
  wrap(pe.why, "semibold", 12, w - P - tx, 2).forEach((l, i) => (b += enter(text(tx, y + 31 + i * 15, l, { f: "semibold", size: 12, fill: C.fg }), "fd")));
  y += 44 + 24;

  // heatmap (diagonal cascade), exactly P … w − P wide
  const days = s.recent.days, off = days[0]?.[2] ?? 0, cols = Math.ceil((days.length + off) / 7);
  const hw = w - P * 2, gap = 2, cs = (hw - (cols - 1) * gap) / cols, max = Math.max(...days.map((d) => d[1]), 1);
  let cells = "";
  days.forEach(([, v], i) => {
    const idx = i + off, col = Math.floor(idx / 7), row = idx % 7;
    cells += at(cell(col * (cs + gap), row * (cs + gap), cs, PAL.ink, v ? 0.3 + 0.7 * Math.sqrt(v / max) : 0.1), "pp", 0.5 + (col + row) * 0.012);
  });
  b += `<g transform="translate(${P} ${y})">${cells}</g>`;
  y += 7 * (cs + gap) + 22;

  // weekday rhythm; labels sit on h − P
  const best = s.weekday.indexOf(Math.max(...s.weekday)), wm = Math.max(...s.weekday, 1);
  const g2 = 8, bw = (hw - 6 * g2) / 7, bh = h - P - 18 - y;
  for (let i = 0; i < 7; i++) {
    const hh = Math.max(4, (s.weekday[i] / wm) * bh), bx = P + i * (bw + g2);
    b += at(sq(bx, y + bh - hh, bw, hh, { r: Math.min(R.chip, bw / 2), fill: PAL.ink, opacity: i === best ? 1 : 0.22 }), "gr", 0.9 + i * 0.05);
    b += text(bx + bw / 2, h - P, DAYS[i], { f: "mono", size: 9.5, fill: i === best ? C.fg : C.sub, anchor: "middle" });
  }
  const decor =
    deco(shapes.blob(w - 40, h - 70, 110, PAL.paper, 0.5), "fd", 0) +
    deco(shapes.squiggle(P + 200, P + 6, 110, 6, PAL.ink, 4, 3, 0.18), "fd", 0.3) +
    shapes.grain(w, h, 0.06);
  return { w, h, body: b, decor, bg: C.bg, title: `${s.streak.longest}-day longest streak. ${pe.label}.` };
}

// ------------------------------------------------------------------ languages
export function languages(s) {
  const C = LOUD.languages, w = W.full, h = 214, P = PAD.full;
  const top = s.languages.slice(0, 6), rest = 1 - top.reduce((a, l) => a + l.pct, 0);
  const segs = rest > 0.005 ? [...top, { name: "Other", pct: rest }] : top;
  const colors = [PAL.sand, PAL.coral, PAL.teal, PAL.paper, PAL.blush, PAL.sky, "#7C91AD"];
  let b = enter(label(P, P + EB, "Top language · weighted by commits · 12 months", { fill: C.accent }));
  const lead = top[0], size = fit(lead.name, "display", 80, 520), base = P + 26 + size * 0.74;
  b += enter(text(P - 3, base, lead.name, { f: "display", size, fill: C.fg }));
  b += enter(text(P + width(lead.name, "display", size) + 12, base, `${Math.round(lead.pct * 100)}%`, { f: "display", size: 34, fill: C.accent }));

  const ly = h - P, by = ly - 44, bw = w - P * 2;
  let x = P;
  segs.forEach((l, i) => {
    const sw = Math.max(2, l.pct * bw - (i < segs.length - 1 ? 3 : 0));
    b += at(sq(x, by, sw, 16, { r: i === 0 || i === segs.length - 1 ? "pill" : 3, fill: colors[i] }), "sw", 0.4 + i * 0.08);
    x += l.pct * bw;
  });
  let lx = P;
  segs.forEach((l, i) => {
    const pc = `${Math.round(l.pct * 100)}%`, iw = 18 + width(l.name, "semibold", 13.5) + 6 + width(pc, "mono", 10.5) + 22;
    if (lx + iw - 22 > w - P) return;
    b += enter(sq(lx, ly - 10, 11, 11, { r: 3, fill: colors[i] }) + text(lx + 18, ly, l.name, { f: "semibold", size: 13.5, fill: C.fg }) +
      text(lx + 18 + width(l.name, "semibold", 13.5) + 6, ly, pc, { f: "mono", size: 10.5, fill: C.sub }), "fd");
    lx += iw;
  });
  const decor =
    deco(shapes.circle(w - 90, 18, 92, PAL.coral), "pp", 0.15) +
    deco(shapes.capsule(w - 250, 92, 150, 40, -24, PAL.sand), "sp", 0.3) +
    deco(shapes.burst(w - 72, 116, 20, PAL.paper, 6, 4), "sp", 0.5, true) +
    deco(shapes.dots(w - 440, P + 4, 7, 3, 13, PAL.paper, 1.8, 0.35), "fd", 0.4) +
    shapes.grain(w, h, 0.06);
  return { w, h, body: b, decor, bg: C.bg, title: `Top language: ${lead.name}` };
}

// ------------------------------------------------------------------ contributions per year
export function years(s) {
  const C = LOUD.years, w = W.half, h = HIST_H, P = PAD.half;
  const ys = s.yearly, best = ys.reduce((a, y) => (y.contributions > a.contributions ? y : a), ys[0]);
  const prev = ys.find((y) => y.year === best.year - 1);
  let b = enter(label(P, P + EB, `Contributions per year · since ${ys[0].year}`, { fill: C.sub }));
  const size = 96, base = P + 26 + size * 0.74;
  b += enter(odometer(P - 4, base, String(best.year), { size, fill: C.fg, delay: 0.25 }));
  b += enter(text(P, base + 32, `was the big one: ${fmt(best.contributions)}`, { f: "display-semi", size: 21, fill: C.fg }));
  if (prev?.contributions) b += enter(text(P, base + 54, `${(best.contributions / prev.contributions).toFixed(1)}× more than ${prev.year}`, { f: "mono", size: 12, fill: C.sub }));

  // line + area chart spanning P … w − P, year labels on h − P
  const cx0 = P + 7, cx1 = w - P - 7, cy0 = base + 90, cy1 = h - P - 24;
  const mx = Math.max(...ys.map((y) => y.contributions), 1);
  const pts = ys.map((y, i) => [cx0 + (ys.length === 1 ? 0 : (i / (ys.length - 1)) * (cx1 - cx0)), cy1 - (y.contributions / mx) * (cy1 - cy0)]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (x0 + x1) / 2; d += `C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; }
  const gid = uid("ar");
  b += at(`<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.coral}" stop-opacity=".55"/><stop offset="1" stop-color="${PAL.coral}" stop-opacity="0"/></linearGradient><path d="${d}L${pts.at(-1)[0]} ${cy1}L${pts[0][0]} ${cy1}Z" fill="url(#${gid})"/>`, "fd", 0.9);
  b += `<path d="${d}" fill="none" stroke="${PAL.ink}" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="1" class="ln" style="animation-delay:.5s"/>`;
  pts.forEach(([x, y], i) => {
    const isBest = ys[i] === best, anchor = i === 0 ? "start" : i === ys.length - 1 ? "end" : "middle";
    const lx = anchor === "start" ? P : anchor === "end" ? w - P : x;
    b += at(`<circle cx="${x}" cy="${y}" r="${isBest ? 7 : 5}" fill="${isBest ? PAL.coral : PAL.ink}" stroke="${PAL.ink}" stroke-width="${isBest ? 3 : 0}"/>`, "pp", 0.7 + i * 0.12);
    b += text(lx, h - P, `'${String(ys[i].year).slice(2)}`, { f: "mono", size: 11, fill: C.sub, anchor });
    b += at(text(lx, y - 14, fmt(ys[i].contributions), { f: "mono", size: 10.5, fill: C.fg, anchor }), "fd", 1 + i * 0.1);
  });
  const decor =
    deco(shapes.sparkle(w - P - 24, P + 40, 24, PAL.coral), "sp", 0.3, true) +
    deco(shapes.dots(w - P - 40, P + 92, 4, 3, 13, PAL.ink, 1.8, 0.3), "fd", 0.4) +
    deco(shapes.wedge(w, 0, 80, PAL.paper, 90, 180), "dr", 0.2) +
    shapes.grain(w, h, 0.06);
  return { w, h, body: b, decor, bg: C.bg, title: `Contributions per year since ${ys[0].year}` };
}

// ------------------------------------------------------------------ open source
export function oss(s) {
  const C = LOUD.oss, w = W.half, h = HIST_H, P = PAD.half, pr = s.pullRequests;
  const pkgs = s.packages ?? [], dl = pkgs.reduce((a, q) => a + (q.monthly ?? 0), 0);
  let b = enter(label(P, P + EB, "Open source · pull requests", { fill: C.sub }));
  const size = 96, base = P + 26 + size * 0.74;
  const rr = 46, rcx = w - P - rr - 6, rcy = P + 60, pct = pr.total ? pr.merged / pr.total : 0;
  b += enter(ring(rcx, rcy, rr, pct, { color: PAL.coral, track: "#E2DDD2", sw: 12 }) +
    text(rcx, rcy + 8, `${Math.round(pct * 100)}%`, { f: "display", size: 23, fill: C.fg, anchor: "middle" }) +
    label(rcx, rcy + rr + 24, "merged", { fill: C.sub, size: 9.5, anchor: "middle" }), "pp");
  b += enter(odometer(P - 4, base, fmt(pr.merged), { size, fill: C.fg, delay: 0.25 }));
  b += enter(text(P, base + 32, "pull requests merged", { f: "display-semi", size: 21, fill: C.fg }));
  b += enter(text(P, base + 54, `${fmt(pr.total)} opened · ${pr.outsideRepos} repos beyond my own`, { f: "mono", size: 11.5, fill: C.sub }));

  // packages box sits on the bottom margin; upstream pills directly above it
  const boxH = 60, boxY = h - P - boxH;
  if (pkgs.length) {
    const regs = [...new Set(pkgs.map((q) => q.registry))];
    b += enter(sq(0, 0, w - P * 2, boxH, { r: R.tile, fill: PAL.ink, opacity: 0.06 }) +
      text(16, 26, `${pkgs.length} packages published`, { f: "display", size: 18, fill: C.fg }) +
      text(16, 46, `${regs.join(" · ")}${dl ? `  ·  ${fmt(dl)} downloads last month` : ""}`, { f: "mono", size: 10.5, fill: C.sub }), "in", P, boxY);
  }
  const ups = Object.keys(pr.publicOutside ?? {});
  if (ups.length) {
    const py = boxY - 16 - 30;
    b += enter(label(P, py - 10, "Upstream contributions", { fill: C.sub, size: 9.5 }));
    let x = P;
    for (const u of ups.slice(0, 2)) {
      const pl = pill(0, 0, u, { f: "semibold", size: 12, h: 30, upper: false, padX: 13, fill: PAL.ink, color: PAL.paper });
      if (x + pl.w > w - P) break;
      b += enter(pl.markup, "in", x, py);
      x += pl.w + 8;
    }
  }
  const decor =
    deco(shapes.blob(w - 60, h - 40, 120, PAL.teal, 0.55), "fd", 0) +
    deco(shapes.squiggle(P + 220, P + 6, 100, 6, PAL.coral, 4, 3, 0.6), "fd", 0.3) +
    shapes.grain(w, h, 0.05);
  return { w, h, body: b, decor, bg: C.bg, title: `${fmt(pr.merged)} of ${fmt(pr.total)} pull requests merged` };
}

// ------------------------------------------------------------------ fine-tuning lab
export function lab(p) {
  const C = LOUD.lab, L = p.lab, w = W.full, P = PAD.full;
  let b = enter(label(P, P + EB, L.kicker, { fill: C.accent }));
  const size = fit(L.title, "display", 54, 560), base = P + 26 + size * 0.74;
  b += enter(text(P - 2, base, L.title, { f: "display", size, fill: C.fg }));
  const sub = wrap(L.subtitle, "regular", 14.5, 600, 2);
  sub.forEach((l, i) => (b += enter(text(P, base + 30 + i * 20, l, { size: 14.5, fill: C.sub }))));

  // pipeline: equal tiles spanning P … w − P, joined by a drawn connector
  const n = L.steps.length, G = 14, tw = (w - P * 2 - G * (n - 1)) / n, th = 104;
  const ty = base + 30 + sub.length * 20 + 20, h = ty + th + P;
  const lineY = ty + th / 2;
  b += `<path d="M${P + tw / 2} ${lineY}H${w - P - tw / 2}" stroke="${C.accent}" stroke-width="2" stroke-dasharray="1" pathLength="1" class="ln" style="animation-delay:.6s" stroke-opacity=".7"/>`;
  L.steps.forEach((st, i) => {
    const x = P + i * (tw + G);
    let c = sq(0, 0, tw, th, { fill: "#0A2C33", stroke: "#2C5A63" });
    c += `<circle cx="${tw - 18}" cy="18" r="9" fill="${i === n - 1 ? C.accent : "none"}" stroke="${C.accent}" stroke-width="1.6"/>` + text(tw - 18, 22, i + 1, { f: "mono", size: 10, fill: i === n - 1 ? PAL.ink : C.accent, anchor: "middle" });
    c += label(14, 26, st.k, { fill: C.accent, size: 9.5 });
    c += text(14, 56, truncate(st.v, "semibold", 14.5, tw - 28), { f: "semibold", size: 14.5, fill: C.fg });
    c += text(14, th - 18, truncate(st.d, "mono", 10, tw - 28), { f: "mono", size: 10, fill: C.sub });
    b += enter(c, "in", x, ty);
  });
  const decor =
    deco(shapes.blob(w - 150, 70, 160, PAL.teal, 0.35), "fd", 0) +
    deco(shapes.circle(w - 110, 40, 66, PAL.sand), "pp", 0.2, true) +
    deco(shapes.rings(w - 110, 40, 80, PAL.paper, 4, 16, 1.2, 0.18), "sp", 0.35) +
    deco(shapes.sparkle(w - 230, 120, 18, PAL.coral), "sp", 0.5, true) +
    shapes.grain(w, h, 0.06);
  return { w, h, body: b, decor, bg: C.bg, title: `${L.title} ${L.subtitle}` };
}

// ------------------------------------------------------------------ footer + CTA buttons
export function footer(p) {
  const C = LOUD.footer, w = W.full, h = 300, P = PAD.hero, f = p.footer;
  let b = enter(label(P, P + EB, "Let's talk", { fill: C.accent }));
  const s = Math.min(fit(f.line1, "display", 70, 520), fit(f.line2, "display", 70, 520));
  const y1 = P + 26 + s * 0.74;
  b += enter(text(P - 4, y1, f.line1, { f: "display", size: s, fill: C.fg }));
  b += enter(text(P - 4, y1 + s * 0.95, f.line2, { f: "display", size: s, fill: C.accent }));
  b += enter(text(P, h - P - 22, truncate(f.sub, "regular", 14, 560), { size: 14, fill: C.sub }), "fd");
  b += enter(text(P, h - P, `${p.email}  ·  ${p.website.replace(/^https?:\/\/(www\.)?/, "")}`, { f: "mono", size: 12, fill: C.sub }), "fd");
  b += enter(text(w - P, h - P, "Auto-updated daily via GitHub Actions", { f: "mono", size: 10.5, fill: "#7F8DA0", anchor: "end" }), "fd");
  const decor =
    deco(shapes.blob(w - 130, 120, 170, PAL.navy, 0.9), "fd", 0) +
    deco(shapes.circle(w - 120, 118, 80, PAL.teal), "pp", 0.2, true) +
    deco(shapes.capsule(w - 196, 196, 124, 38, -22, PAL.coral), "sp", 0.35) +
    deco(shapes.sparkle(w - 46, 44, 22, PAL.sand), "sp", 0.5, true) +
    deco(shapes.squiggle(w - 300, 52, 100, 7, PAL.sand, 4, 5), "fd", 0.45) +
    shapes.grain(w, h, 0.06);
  return { w, h, body: b, decor, bg: C.bg, title: `${f.line1} ${f.line2}` };
}

// Pill button: icon inset = arrow inset = (h − size) / 2, so both ends are symmetric.
export function cta(c, slot) {
  const w = W[slot], h = 60, fill = c.primary ? PAL.coral : PAL.ink, fg = c.primary ? PAL.ink : PAL.paper;
  const I = 18, A = 30, aI = (h - A) / 2;
  let b = enter(ctaIcon(c.id, I, I, 24, fg), "pp");
  const room = w - (I + 36) - (A + aI + 10), size = fit(c.label, "display", 16, room, 13);
  b += enter(text(I + 24 + 12, 31 + size * 0.36, truncate(c.label, "display", size, room), { f: "display", size, fill: fg }));
  b += enter(arrow(w - aI - A, aI, { fill: c.primary ? PAL.ink : PAL.coral, color: c.primary ? PAL.coral : PAL.ink, s: A }), "pp");
  return { w, h, body: b, bg: fill, r: h / 2, title: c.label };
}
