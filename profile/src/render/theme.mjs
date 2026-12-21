// Design tokens. Two kinds of card alternate down the page:
//   LOUD  – one saturated signature colour, identical in light and dark (written once, no <picture>)
//   CALM  – neutral surface that follows the GitHub theme, carrying one accent from its group
// Palette is the original profile theme (navy, cream, coral, teal, sand) pushed to full saturation.

// Concentric corner radii: inner = outer − inset, so nested curves share a centre.
export const R = { card: 34, pad: 20, inset: 8, cell: 2 };
R.tile = R.card - R.pad; // 14
R.chip = R.tile - R.inset; // 6

// Each SVG carries a transparent gutter, so neighbouring tiles meet with a 2·GUT gap.
export const GUT = 8;
// README widths are fractions of a 900-unit row.
export const SLOT = { full: 900, half: 450, third: 300, quarter: 225 };
export const W = Object.fromEntries(Object.entries(SLOT).map(([k, v]) => [k, v - GUT * 2]));
// One content inset per card width. Every text edge, tile grid and chart inside a card snaps to it.
export const PAD = { hero: 40, full: 32, half: 28, third: 24, quarter: 16 };

export const PAL = {
  ink: "#0E1A2B",
  paper: "#F4F2ED",
  navy: "#1E3A5F",
  coral: "#F0565C",
  teal: "#8ED3D6",
  sand: "#FFD27A",
  sky: "#C9E7E9",
  blush: "#FFB4A8",
  deep: "#0F3D46",
};

// fg = main text, sub = secondary text (≥4.5:1 on bg), accent = highlight shapes/marks.
export const LOUD = {
  hero: { bg: PAL.ink, fg: PAL.paper, sub: "#B9C4D2", accent: PAL.coral, alt: PAL.teal },
  stats: { bg: PAL.coral, fg: PAL.ink, sub: "#3A1014", accent: PAL.paper, alt: PAL.sand },
  activity: { bg: PAL.teal, fg: PAL.ink, sub: "#123F45", accent: PAL.coral, alt: PAL.paper },
  languages: { bg: PAL.navy, fg: PAL.paper, sub: "#C9D6E6", accent: PAL.sand, alt: PAL.coral },
  years: { bg: PAL.sand, fg: PAL.ink, sub: "#4A3410", accent: PAL.coral, alt: PAL.navy },
  oss: { bg: PAL.paper, fg: PAL.ink, sub: "#465163", accent: PAL.coral, alt: PAL.teal },
  lab: { bg: PAL.deep, fg: PAL.paper, sub: "#B8D3D6", accent: PAL.sand, alt: PAL.teal },
  footer: { bg: PAL.ink, fg: PAL.paper, sub: "#B9C4D2", accent: PAL.coral, alt: PAL.teal },
};

export const THEMES = {
  light: { name: "light", surface: "#F7F6F2", stroke: "#E4E0D6", tile: "#FFFFFF", text: PAL.ink, muted: "#455162", faint: "#677284", track: "#E7E3DA" },
  dark: { name: "dark", surface: "#111B2A", stroke: "#22324A", tile: "#18263A", text: PAL.paper, muted: "#B3BECC", faint: "#8E9DB2", track: "#22324A" },
};

// Calm-card accents. `shape` is decorative; light/dark are text-safe tones for each theme.
export const GROUP = {
  ai: { shape: PAL.teal, light: "#1C7177", dark: PAL.teal },
  int: { shape: PAL.sand, light: "#8F5B00", dark: PAL.sand },
  ops: { shape: PAL.coral, light: "#C4343B", dark: PAL.coral },
  now: { shape: PAL.coral, light: "#C4343B", dark: PAL.coral },
  projects: { shape: PAL.coral, light: "#C4343B", dark: PAL.coral },
  shipped: { shape: PAL.teal, light: "#1C7177", dark: PAL.teal },
  writing: { shape: PAL.sand, light: "#8F5B00", dark: PAL.sand },
  packages: { shape: PAL.teal, light: "#1C7177", dark: PAL.teal },
  stack: { shape: PAL.coral, light: "#C4343B", dark: PAL.coral },
  connect: { shape: PAL.teal, light: "#1C7177", dark: PAL.teal },
  experience: { shape: PAL.coral, light: "#C4343B", dark: PAL.coral },
  education: { shape: PAL.teal, light: "#1C7177", dark: PAL.teal },
  stars: { shape: PAL.sand, light: "#8F5B00", dark: PAL.sand },
};
export const accent = (group, t) => GROUP[group][t.name];

// Band colours for per-item tiles; `ink` says whether dark text reads on it.
export const CYCLE = [
  { bg: PAL.coral, ink: true },
  { bg: PAL.teal, ink: true },
  { bg: PAL.sand, ink: true },
  { bg: PAL.navy, ink: false },
  { bg: PAL.blush, ink: true },
  { bg: PAL.sky, ink: true },
];
