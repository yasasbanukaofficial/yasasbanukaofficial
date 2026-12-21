# Profile cards

Generates the root `README.md` and every animated SVG card it embeds. A GitHub Action re-runs it
daily, so numbers, recent repos and blog posts stay current.

```sh
cd profile
npm ci
GITHUB_TOKEN=$(gh auth token) node src/index.mjs   # fetch live data + render
node src/index.mjs --offline                        # render from data/stats.json only
```

## What to edit

- `data/profile.json`: all copy (hero, pillars, featured projects, stack, socials, footer CTAs).
  `hideFromShipped` takes regexes for repos that should never appear under "Recently shipped".
- `templates/README.md`: page order. `<!-- tiles: X -->` expands to every card in group/key `X`.
  A card that isn't placed fails the build. **Never edit the root README.md by hand.**
- `src/render/theme.mjs`: colours, radii, slot widths.

## How it works

- **Live data** (`src/fetch.mjs`): GitHub GraphQL (all-time and per-year contributions, streaks,
  commit-weighted languages (`languageExclude` skips mirrors), PRs, recent repos), npm and PyPI (versions + monthly downloads) and the
  Medium RSS feed. A failing source keeps its last snapshot in `data/stats.json`.
- **Two card families**: *loud* cards (hero, stats, streak, languages, history, open source,
  footer) use one signature colour and are written once; *calm* cards follow GitHub's light/dark
  theme via `<picture>`.
- **Type**: Bricolage Grotesque, Inter and JetBrains Mono (OFL), measured with opentype.js and
  subset per card, so every SVG embeds only the glyphs it draws.
- **Motion**: CSS that plays once (odometer digits, staggered rise, bars, heatmap cascade, name
  shimmer). `prefers-reduced-motion` disables it.
- **Links**: SVGs load through `<img>`, so each clickable item is its own SVG wrapped in `<a>`.
- **Icons**: skillicons.dev where available (cached in `assets/icons/skill/`), otherwise a matching
  tile drawn from Simple Icons (CC0).
- Each SVG must stay under 150 KB, and stale cards are deleted automatically.
- **Hosting**: cards and `data/stats.json` are published to a secret gist (`cardsBase` in
  `profile.json`), not committed here, so the daily refresh doesn't bump this repo to the top of
  the repo list. README.md references fixed card names (e.g. `repo-1`, `post-1`), so a scheduled
  run never changes it; it is only committed after you edit `profile/` yourself. Use `--local` to write a
  README that points at `dist/cards/` for local previews. The workflow's `PROFILE_TOKEN` needs the
  `repo`, `read:user` and `gist` scopes.
