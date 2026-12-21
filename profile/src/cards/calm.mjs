// CALM cards: neutral surfaces that follow the GitHub theme, each with one group accent.
// Same layout rule as the loud cards: one inset P per slot, eyebrow at P + 11, last baseline at h − P.
import { text, label, sq, pill, enter, at, odometer, shapes, deco, arrow, star, fmt } from "../render/svg.mjs";
import { width, fit, truncate, wrap } from "../render/fonts.mjs";
import { GROUP, accent, PAL, R, W, PAD, CYCLE } from "../render/theme.mjs";
import { fmtDate, ctaIcon } from "./kit.mjs";

const EB = 11;
export const CAREER_H = 372; // experience + education share a row

// ------------------------------------------------------------------ section header
export function header(title, note, group) {
  return (t) => {
    const w = W.full, h = 84, P = PAD.full, mid = h / 2;
    let b = enter(shapes.sparkle(P + 11, mid, 11, GROUP[group].shape), "sp");
    b += enter(text(P + 32, mid + 10.5, title, { f: "display", size: 30, fill: t.text }));
    if (note) b += enter(text(w - P, mid + 4, note, { f: "mono", size: 11.5, fill: t.faint, anchor: "end" }), "fd");
    return { w, h, body: b, bg: t.surface, stroke: t.stroke, title };
  };
}

// ------------------------------------------------------------------ stars strip (replaces the views badge)
export function stars(p, s) {
  return (t) => {
    const w = W.full, h = 92, P = PAD.full, D = 48, cy = h / 2;
    let b = enter(sq(P, cy - D / 2, D, D, { r: "pill", fill: GROUP.stars.shape }) + ctaIcon("star", P + 12, cy - 12, 24, PAL.ink), "pp");
    const num = fmt(s.stars), nx = P + D + 16, size = 44;
    b += enter(odometer(nx, cy + 15, num, { size, fill: t.text, delay: 0.2 }));
    const lx = nx + width(num, "display", size) + 14;
    b += enter(text(lx, cy - 3, "stars earned", { f: "display-semi", size: 18, fill: t.text }));
    b += enter(text(lx, cy + 16, `across ${s.publicRepos} public repos · ${fmt(s.followers)} followers`, { f: "mono", size: 11, fill: t.faint }), "fd");
    const cta = "Star something you like";
    const cw = width(cta, "semibold", 13) + 30 + 26 + 8;
    b += enter(sq(0, 0, cw, 40, { r: "pill", fill: t.tile, stroke: t.stroke }) + text(18, 25, cta, { f: "semibold", size: 13, fill: t.text }) + arrow(cw - 32, 7, { fill: GROUP.stars.shape, color: PAL.ink, s: 26 }), "pp", w - P - cw, cy - 20);
    return { w, h, body: b, bg: t.surface, stroke: t.stroke, r: R.card, title: `${num} stars earned across ${s.publicRepos} public repos` };
  };
}

// ------------------------------------------------------------------ now
export function now(p, s) {
  return (t) => {
    const w = W.full, P = PAD.full, acc = accent("now", t), row = 34;
    const post = s.posts?.[0], push = s.latestPush;
    const rows = [
      ["Role", `${p.experience[0].role} @ ${p.experience[0].company}`],
      ["Focus", p.now.focus],
      push && ["Latest push", `${push.repo}: ${push.message}`, fmtDate(push.date)],
      post && ["Latest post", post.title, fmtDate(post.date)],
      ["Approach", p.now.approach],
    ].filter(Boolean);
    const first = P + 48, h = first + (rows.length - 1) * row + P;
    const x = P + 22, vx = x + 118;
    let b = enter(label(x, P + EB, "Now", { fill: acc }));
    b += enter(text(x + 40, P + EB, "currently", { f: "display", size: 15, fill: t.muted }));
    rows.forEach(([k, v, d], i) => {
      const y = first + i * row, dw = d ? width(d, "mono", 11) + 20 : 0;
      let c = label(x, y, k, { fill: t.faint, size: 10 });
      c += text(vx, y, truncate(v, "semibold", 15, w - P - vx - dw), { f: "semibold", size: 15, fill: t.text });
      if (d) c += text(w - P, y, d, { f: "mono", size: 11, fill: t.faint, anchor: "end" });
      b += enter(c);
    });
    b += enter(sq(P, P, 6, h - P * 2, { r: "pill", fill: GROUP.now.shape }), "gr");
    const decor = deco(shapes.rings(w + 10, -10, 40, GROUP.now.shape, 4, 16, 1.5, 0.5), "sp", 0.3);
    return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: "Now: role, focus, latest push and latest post" };
  };
}

// ------------------------------------------------------------------ experience
export function experience(p, s) {
  return (t) => {
    const w = W.half, h = CAREER_H, P = PAD.half, acc = accent("experience", t), shape = GROUP.experience.shape;
    let b = enter(label(P, P + EB, "Experience", { fill: t.faint }));
    // headline number: years building, from the first GitHub year
    const yrs = `${Math.max(1, new Date().getUTCFullYear() - Number(s.createdAt.slice(0, 4)))}+`;
    b += enter(text(w - P, P + 36, yrs, { f: "display", size: 40, fill: acc, anchor: "end" }));
    b += enter(label(w - P, P + 54, "years building", { fill: t.faint, size: 9, anchor: "end" }), "fd");

    let y = P + 84;
    const items = p.experience;
    const lineX = P + 7;
    items.forEach((e, i) => {
      const top = y;
      b += enter(`<circle cx="${lineX}" cy="${y - 6}" r="7" fill="${i === 0 ? shape : "none"}" stroke="${shape}" stroke-width="2"/>`, "pp");
      const x = P + 26, mw = w - P - x;
      b += enter(text(x, y, truncate(e.role, "display", 18, mw), { f: "display", size: 18, fill: t.text }));
      y += 20;
      b += enter(text(x, y, truncate(e.company, "regular", 13, mw), { size: 13, fill: t.muted }));
      y += 19;
      b += enter(label(x, y, e.period, { fill: acc, size: 10 }));
      y += 20;
      for (const pt of e.points) {
        const ls = wrap(pt, "regular", 12.5, mw - 12, 2);
        b += enter(`<circle cx="${x + 3}" cy="${y - 4}" r="2" fill="${t.faint}"/>` + ls.map((l, j) => text(x + 12, y + j * 16, l, { size: 12.5, fill: t.muted })).join(""));
        y += ls.length * 16 + 4;
      }
      if (i < items.length - 1) {
        b += `<path d="M${lineX} ${top + 4}V${y + 12}" stroke="${t.stroke}" stroke-width="2"/>`;
        y += 26;
      }
    });
    return { w, h, body: b, bg: t.surface, stroke: t.stroke, title: `Experience: ${p.experience[0].role} at ${p.experience[0].company}` };
  };
}

// ------------------------------------------------------------------ education + achievements
export function education(p) {
  return (t) => {
    const w = W.half, h = CAREER_H, P = PAD.half, acc = accent("education", t);
    let b = enter(label(P, P + EB, "Education", { fill: t.faint }));
    let y = P + 26;
    const tw = w - P * 2, th = 62;
    for (const e of p.education) {
      let c = sq(0, 0, tw, th, { fill: t.tile, stroke: t.stroke });
      c += text(14, 26, truncate(e.school, "display", 15.5, tw - 28 - width(e.period, "mono", 10) - 12), { f: "display", size: 15.5, fill: t.text });
      c += text(tw - 14, 26, e.period, { f: "mono", size: 10, fill: t.faint, anchor: "end" });
      c += text(14, 46, truncate(e.program, "regular", 12.5, tw - 28), { size: 12.5, fill: t.muted });
      b += enter(c, "in", P, y);
      y += th + 10;
    }
    y += 22;
    b += enter(label(P, y, "Achievements & certifications", { fill: t.faint }));
    b += enter(text(w - P, y + 8, String(p.achievements.length), { f: "display", size: 34, fill: acc, anchor: "end" }));
    y += 30;
    for (const a of p.achievements) {
      const dw = width(a.meta, "mono", 9.5) + 12;
      b += enter(`<circle cx="${P + 3}" cy="${y - 4}" r="2.6" fill="${GROUP.education.shape}"/>` +
        text(P + 14, y, truncate(a.title, "regular", 12.5, tw - 14 - dw), { size: 12.5, fill: t.text }) +
        text(w - P, y, a.meta, { f: "mono", size: 9.5, fill: t.faint, anchor: "end" }));
      y += 23;
    }
    const decor = deco(shapes.rings(w + 6, -6, 34, GROUP.education.shape, 3, 13, 1.4, 0.5), "sp", 0.3);
    return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: `Education: ${p.education[0].program}, ${p.education[0].school}` };
  };
}

// ------------------------------------------------------------------ pillars (what I do)
const pillarIcon = (group, ink, acc) => {
  if (group === "ai") {
    const hs = [12, 20, 16, 28, 24, 36];
    return hs.map((hh, i) => sq(i * 8, 38 - hh, 5, hh, { r: 2, fill: i === 5 ? acc : ink, opacity: i === 5 ? 1 : 0.35 })).join("") +
      `<path d="M1 26L9 18L17 21L25 9L33 12L41 1" fill="none" stroke="${acc}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (group === "int") {
    const N = [[4, 8], [4, 30], [22, 0], [22, 19], [22, 38], [42, 19]], E = [[0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [3, 5], [4, 5]];
    return E.map(([a, c]) => `<line x1="${N[a][0]}" y1="${N[a][1]}" x2="${N[c][0]}" y2="${N[c][1]}" stroke="${ink}" stroke-width="1.6" stroke-opacity=".45"/>`).join("") +
      N.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${i === 5 ? acc : "none"}" stroke="${i === 5 ? acc : ink}" stroke-width="1.8"/>`).join("");
  }
  return `<path d="M4 19H44" stroke="${ink}" stroke-width="1.6" stroke-opacity=".45"/>` +
    [0, 16, 32].map((x, i) => sq(x, 11, 14, 16, { r: 4, fill: i === 2 ? acc : "none", stroke: i === 2 ? acc : ink, sw: 1.8 })).join("") +
    `<path d="M2 34q22 9 44 0" fill="none" stroke="${ink}" stroke-width="1.6" stroke-opacity=".45" stroke-dasharray="3 3"/>`;
};

export function pillar(pl) {
  return (t) => {
    const w = W.third, h = 330, P = PAD.third, acc = accent(pl.group, t), shape = GROUP[pl.group].shape;
    let b = enter(`<g transform="translate(${P} ${P})">${pillarIcon(pl.group, t.text, acc)}</g>`, "pp");
    b += enter(label(P, P + 72, pl.kicker, { fill: acc, size: 10.5 }));
    const tl = wrap(pl.title, "display", 22, w - P * 2, 2);
    tl.forEach((l, i) => (b += enter(text(P, P + 102 + i * 26, l, { f: "display", size: 22, fill: t.text }))));
    let y = P + 102 + tl.length * 26 + 10;
    for (const pt of pl.points) {
      const ls = wrap(pt, "regular", 13, w - P * 2 - 18, 2);
      b += enter(sq(P, y - 9, 8, 8, { r: 2.5, fill: shape }) + ls.map((l, i) => text(P + 18, y + i * 17, l, { size: 13, fill: t.muted })).join(""));
      y += ls.length * 17 + 8;
    }
    b += `<path d="M${P} ${h - P - 22}H${w - P}" stroke="${t.stroke}"/>`;
    b += enter(text(P, h - P, truncate(pl.tools, "mono", 10.5, w - P * 2), { f: "mono", size: 10.5, fill: t.faint }), "fd");
    const decor = deco(shapes.circle(w - 30, 26, 58, shape, 0.9), "pp", 0.2) + deco(shapes.rings(w - 30, 26, 70, shape, 3, 13, 1.3, 0.45), "sp", 0.35);
    return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: `${pl.kicker}: ${pl.title}` };
  };
}

// ------------------------------------------------------------------ featured project
// The colour band is a concentric inner tile (inset 10, radius R.card − 10). Text, initial and
// arrow all sit on the same P = 24 inset, so the band's content lines up with the body below.
export function project(pr, i, live) {
  return (t) => {
    const w = W.third, h = 236, P = PAD.third, c = CYCLE[i % CYCLE.length], on = c.ink ? PAL.ink : PAL.paper, BI = 10, BH = 96;
    let b = enter(sq(BI, BI, w - BI * 2, BH, { r: R.card - BI, fill: c.bg }), "fd");
    const band = [
      shapes.circle(w - 46, 26, 50, PAL.paper, 0.25), shapes.rings(w - 30, BI + BH, 30, on, 3, 12, 1.4, 0.3),
      shapes.squiggle(w - 150, 86, 110, 6, on, 4, 3, 0.35), shapes.dots(w - 128, 32, 6, 3, 12, on, 1.8, 0.35),
    ][i % 4];
    b += `<clipPath id="band"><path d="M${BI} ${BI}h${w - BI * 2}v${BH}H${BI}z"/></clipPath><g clip-path="url(#band)">${deco(band, "pp", 0.2)}</g>`;
    const init = pr.name.replace(/[^A-Za-z0-9]/g, "")[0]?.toUpperCase() ?? "#";
    b += enter(text(P - 2, BI + BH - 16, init, { f: "display", size: 62, fill: on }));
    b += enter(arrow(w - P - 28, P, { fill: on, color: c.bg }), "pp");
    const ny = BI + BH + 32;
    b += enter(text(P, ny, truncate(pr.name, "display", 20, w - P * 2), { f: "display", size: 20, fill: t.text }));
    wrap(pr.description, "regular", 12.5, w - P * 2, 2).forEach((l, j) => (b += enter(text(P, ny + 23 + j * 18, l, { size: 12.5, fill: t.muted }))));
    let mx = P, my = h - P, meta = "";
    if (live?.stars > 0) {
      meta += star(mx, my - 10, t.muted) + text(mx + 15, my, fmt(live.stars), { f: "mono", size: 10.5, fill: t.muted });
      mx += 15 + width(fmt(live.stars), "mono", 10.5) + 12;
    }
    if (live?.language) meta += text(mx, my, live.language, { f: "mono", size: 10.5, fill: t.faint });
    if (pr.badge) {
      const bw = width(pr.badge.toUpperCase(), "mono", 9) + 18;
      meta += sq(w - P - bw, my - 13, bw, 18, { r: "pill", fill: c.bg }) + label(w - P - bw / 2, my - 0.5, pr.badge, { fill: on, size: 9, anchor: "middle" });
    }
    b += enter(meta, "fd");
    return { w, h, body: b, bg: t.surface, stroke: t.stroke, title: `${pr.name}: ${pr.description}` };
  };
}

// ------------------------------------------------------------------ recently shipped repo
export function repo(r) {
  return (t) => {
    const w = W.third, h = 108, P = PAD.third, acc = accent("shipped", t), A = 26;
    let b = enter(sq(P, P + 2, 8, 8, { r: "pill", fill: GROUP.shipped.shape }), "pp");
    b += enter(label(P + 16, P + 10, fmtDate(r.pushedAt), { fill: t.faint, size: 9.5 }), "fd");
    b += enter(arrow(w - P - A, P - 7, { fill: t.tile, color: t.text, s: A }), "pp");
    b += enter(text(P, P + 40, truncate(r.name, "display", 18, w - P * 2), { f: "display", size: 18, fill: t.text }));
    const meta = [r.language, r.stars > 0 ? `★ ${fmt(r.stars)}` : null].filter(Boolean).join("  ·  ") || "repository";
    b += enter(text(P, h - P, truncate(meta, "mono", 10.5, w - P * 2), { f: "mono", size: 10.5, fill: acc }), "fd");
    return { w, h, body: b, bg: t.surface, stroke: t.stroke, title: r.description ? `${r.name}: ${r.description}` : r.name };
  };
}

// ------------------------------------------------------------------ blog post
export function post(po) {
  return (t) => {
    const w = W.half, h = 150, P = PAD.half, acc = accent("writing", t), A = 26;
    let b = enter(label(P, P + EB, `${fmtDate(po.date)} · Medium`, { fill: acc, size: 10 }));
    b += enter(arrow(w - P - A, P + EB - 4 - A / 2, { fill: t.tile, color: t.text, s: A }), "pp");
    wrap(po.title, "display", 19, w - P * 2 - 20, 2).forEach((l, j) => (b += enter(text(P, P + 42 + j * 24, l, { f: "display", size: 19, fill: t.text }))));
    if (po.description) b += enter(text(P, h - P, truncate(po.description, "regular", 12, w - P * 2 - 50), { size: 12, fill: t.muted }), "fd");
    const decor = deco(shapes.wedge(w, h, 56, GROUP.writing.shape, 180, 270), "dr", 0.3);
    return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: po.title };
  };
}

// ------------------------------------------------------------------ packages
export function packages(s) {
  return (t) => {
    const list = (s.packages ?? []).slice(0, 6), w = W.full, P = PAD.full, acc = accent("packages", t);
    const cols = 3, G = 10, tw = (w - P * 2 - G * (cols - 1)) / cols, th = 100;
    const rows = Math.ceil(list.length / cols), top = P + 52, h = top + rows * th + (rows - 1) * G + P;
    const dl = list.reduce((a, q) => a + (q.monthly ?? 0), 0);
    let b = enter(text(P, P + 24, "Published packages", { f: "display", size: 30, fill: t.text }));
    b += enter(text(w - P, P + 22, `${fmt(dl)} downloads last month`, { f: "mono", size: 11.5, fill: acc, anchor: "end" }), "fd");
    const REG = { npm: PAL.coral, PyPI: PAL.teal, Maven: PAL.sand };
    list.forEach((q, i) => {
      const x = P + (i % cols) * (tw + G), y = top + Math.floor(i / cols) * (th + G), I = 16;
      let c = sq(0, 0, tw, th, { fill: t.tile, stroke: t.stroke });
      c += pill(I, I, q.registry, { fill: REG[q.registry], color: PAL.ink, size: 9.5, h: 20, padX: 9 }).markup;
      const v = q.version ? (/^\d/.test(q.version) ? `v${q.version}` : q.version) : "";
      c += text(tw - I, I + 14, v, { f: "mono", size: 10, fill: t.faint, anchor: "end" });
      c += text(I, 62, truncate(q.name.replace(/^@[^/]+\//, ""), "display", 18, tw - I * 2), { f: "display", size: 18, fill: t.text });
      const sub = q.monthly != null ? `${fmt(q.monthly)} downloads / mo` : (q.description ?? "");
      c += text(I, th - I, truncate(sub, "mono", 10.5, tw - I * 2), { f: "mono", size: 10.5, fill: q.monthly != null ? acc : t.muted });
      b += enter(c, "in", x, y);
    });
    const decor = deco(shapes.rings(w + 10, -10, 40, GROUP.packages.shape, 4, 16, 1.5, 0.5), "sp", 0.3);
    return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: `${list.length} published packages` };
  };
}

// ------------------------------------------------------------------ tech stack
export function stack(groups, icons) {
  return (t) => {
    const w = W.full, P = PAD.full, S = 40, G = 10, labelW = 140;
    const perRow = Math.floor((w - P * 2 - labelW + G) / (S + G));
    const total = groups.reduce((a, g) => a + g.icons.filter((i) => icons[i]).length, 0);
    let b = enter(text(P, P + 24, "Tech stack", { f: "display", size: 30, fill: t.text }));
    b += enter(text(w - P, P + 22, `${total} tools, daily drivers`, { f: "mono", size: 11.5, fill: t.faint, anchor: "end" }), "fd");
    let y = P + 50, k = 0;
    groups.forEach((g, gi) => {
      const ids = g.icons.filter((i) => icons[i]);
      b += enter(label(P, y + 17, g.title, { fill: accent(g.group, t), size: 10.5 }));
      b += enter(text(P, y + 34, `${ids.length}`, { f: "display", size: 14, fill: t.faint }), "fd");
      ids.forEach((id, i) => {
        const x = P + labelW + (i % perRow) * (S + G), yy = y + Math.floor(i / perRow) * (S + G);
        b += `<g transform="translate(${x} ${yy}) scale(${S / 256})">${at(icons[id][t.name], "pp", 0.25 + k++ * 0.025)}</g>`;
      });
      y += Math.ceil(ids.length / perRow) * (S + G) - G + (gi < groups.length - 1 ? 18 : 0);
    });
    const h = y + P;
    const decor = deco(shapes.circle(w - 20, h + 10, 90, GROUP.stack.shape, 0.9), "pp", 0.3) + deco(shapes.rings(w - 20, h + 10, 104, GROUP.stack.shape, 3, 14, 1.4, 0.45), "sp", 0.45);
    return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: "Tech stack" };
  };
}

// ------------------------------------------------------------------ social pill
// Concentric with its capsule: the icon circle is inset (h − D) / 2 on top, left and bottom.
export function social(so) {
  return (t) => {
    const w = W.quarter, h = 72, D = 40, I = (h - D) / 2, tx = I + D + 12;
    let b = enter(sq(I, I, D, D, { r: D / 2, fill: t.text }) + ctaIcon(so.id, I + 9, I + 9, 22, t.surface), "pp");
    b += enter(text(tx, h / 2 - 2, truncate(so.label, "display", 16, w - tx - I - 6), { f: "display", size: 16, fill: t.text }));
    b += enter(text(tx, h / 2 + 14, truncate(so.handle, "mono", 10, w - tx - I - 6), { f: "mono", size: 10, fill: t.faint }), "fd");
    return { w, h, body: b, bg: t.surface, stroke: t.stroke, r: h / 2, title: so.label };
  };
}

export { fit };
