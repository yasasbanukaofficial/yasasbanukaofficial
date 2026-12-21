// Small shared helpers for cards.
import { glyph } from "../render/svg.mjs";
import { socialPaths } from "../icons.mjs";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : "");
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

// A one-line "coding personality" derived from the year's calendar.
export function persona(s) {
  const active = s.recent.activeDays, ratio = active / 365;
  const total = s.weekday.reduce((a, b) => a + b, 0) || 1, weekend = (s.weekday[0] + s.weekday[6]) / total;
  if (ratio >= 0.6) return { label: "Always Shipping", why: `active on ${active} of the last 365 days` };
  if (weekend >= 0.38) return { label: "Weekend Hacker", why: `${Math.round(weekend * 100)}% of commits land on weekends` };
  if (s.busiest.count >= 25) return { label: "Burst Builder", why: `peaked at ${s.busiest.count} contributions in one day` };
  return { label: "Steady Builder", why: `active on ${active} of the last 365 days` };
}

// Stroke icons on a 24-unit grid, placed at (x, y) with size s.
const stroke = (inner, x, y, s, color) =>
  `<g transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
const STROKES = {
  portfolio: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>',
  email: '<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  cv: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5"/>',
  star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
};
export function ctaIcon(id, x, y, s, color) {
  if (STROKES[id]) return stroke(STROKES[id], x, y, s, color);
  return socialPaths(id).map((d) => glyph(d, x, y, s, color)).join("");
}
