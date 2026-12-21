// Collects live data into data/stats.json: GitHub (GraphQL), npm, PyPI and the Medium RSS feed.
// Every source is independent: if one fails, its previous snapshot value is kept.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const UA = { "User-Agent": "profile-cards" };

async function getJSON(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}

function gqlClient(token) {
  return async (query, variables = {}) => {
    const r = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { ...UA, Authorization: `bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
    });
    const j = await r.json();
    if (!r.ok || j.errors) throw new Error(`GraphQL: ${JSON.stringify(j.errors ?? j).slice(0, 300)}`);
    return j.data;
  };
}

const MAIN = `query($login:String!){ user(login:$login){
  createdAt followers{totalCount}
  repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, orderBy:{field:PUSHED_AT,direction:DESC}){
    totalCount
    nodes{ name description url homepageUrl stargazerCount pushedAt primaryLanguage{name color}
      defaultBranchRef{ target{ ... on Commit{ messageHeadline committedDate } } } }
  }
  contributionsCollection{
    commitContributionsByRepository(maxRepositories:100){ contributions{totalCount}
      repository{ name isPrivate languages(first:8, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } } } }
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } }
  }
}}`;

const PRS = `query($login:String!, $after:String){ user(login:$login){
  pullRequests(first:100, after:$after){ totalCount pageInfo{hasNextPage endCursor}
    nodes{ merged repository{ nameWithOwner isPrivate stargazerCount owner{login} } } } } }`;

async function github(profile, gql) {
  const { user } = await gql(MAIN, { login: profile.handle });

  // per-year totals since the account was created
  const first = new Date(user.createdAt).getUTCFullYear(), last = new Date().getUTCFullYear();
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const yq = `query($login:String!){ user(login:$login){ ${years.map((y) => `y${y}: contributionsCollection(from:"${y}-01-01T00:00:00Z", to:"${y}-12-31T23:59:59Z"){ totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions totalIssueContributions contributionCalendar{ totalContributions } }`).join(" ")} } }`;
  const yd = (await gql(yq, { login: profile.handle })).user;
  const yearly = years.map((y) => ({
    year: y,
    contributions: yd[`y${y}`].contributionCalendar.totalContributions,
    commits: yd[`y${y}`].totalCommitContributions,
    prs: yd[`y${y}`].totalPullRequestContributions,
    reviews: yd[`y${y}`].totalPullRequestReviewContributions,
    issues: yd[`y${y}`].totalIssueContributions,
  }));
  const sum = (k) => yearly.reduce((a, y) => a + y[k], 0);

  // calendar: last 365 days
  const days = user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  let longest = 0, run = 0;
  for (const d of days) { run = d.contributionCount ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0, i = days.length - 1;
  if (days[i] && !days[i].contributionCount) i--;
  for (; i >= 0 && days[i].contributionCount; i--) current++;
  const weekday = [0, 0, 0, 0, 0, 0, 0];
  for (const d of days) weekday[d.weekday] += d.contributionCount;
  const monthly = {};
  for (const d of days) monthly[d.date.slice(0, 7)] = (monthly[d.date.slice(0, 7)] ?? 0) + d.contributionCount;
  const busiest = days.reduce((a, d) => (d.contributionCount > a.contributionCount ? d : a), days[0]);

  // languages weighted by this year's commits (public repos), notebooks folded into Python.
  // Repos in profile.languageExclude (e.g. a mirror of someone else's code) are skipped.
  const skip = new Set(profile.languageExclude ?? []);
  const lang = {};
  for (const c of user.contributionsCollection.commitContributionsByRepository) {
    if (c.repository.isPrivate || skip.has(c.repository.name)) continue;
    const edges = c.repository.languages.edges, tot = edges.reduce((a, e) => a + e.size, 0) || 1;
    for (const e of edges) {
      const name = e.node.name === "Jupyter Notebook" ? "Python" : e.node.name;
      lang[name] ??= { name, color: name === "Python" ? "#3572A5" : e.node.color, weight: 0 };
      lang[name].weight += (c.contributions.totalCount * e.size) / tot;
    }
  }
  const lt = Object.values(lang).reduce((a, l) => a + l.weight, 0) || 1;
  const languages = Object.values(lang).map((l) => ({ name: l.name, color: l.color, pct: l.weight / lt })).sort((a, b) => b.pct - a.pct);

  // repos
  const repos = user.repositories.nodes;
  const hidden = (profile.hideFromShipped ?? []).map((p) => new RegExp(p, "i"));
  const featured = new Set(profile.projects.map((p) => p.repo));
  const visible = repos.filter((r) => r.name !== profile.handle && !hidden.some((h) => h.test(r.name)));
  const recentRepos = visible.filter((r) => !featured.has(r.name)).slice(0, 6).map((r) => ({
    name: r.name, url: r.url, description: r.description, stars: r.stargazerCount, language: r.primaryLanguage?.name ?? null, pushedAt: r.pushedAt.slice(0, 10),
  }));
  const top = visible.find((r) => r.defaultBranchRef?.target);
  const latestPush = top && { repo: top.name, message: top.defaultBranchRef.target.messageHeadline, date: top.defaultBranchRef.target.committedDate.slice(0, 10) };
  const projects = Object.fromEntries(repos.filter((r) => featured.has(r.name)).map((r) => [r.name, { stars: r.stargazerCount, language: r.primaryLanguage?.name ?? null }]));

  // pull requests (all pages); outside repos are named only when public
  let after = null, prs = [], totalPRs = 0;
  do {
    const d = (await gql(PRS, { login: profile.handle, after })).user.pullRequests;
    totalPRs = d.totalCount; prs = prs.concat(d.nodes);
    after = d.pageInfo.hasNextPage ? d.pageInfo.endCursor : null;
  } while (after);
  const merged = prs.filter((p) => p.merged).length;
  const outside = prs.filter((p) => p.repository.owner.login.toLowerCase() !== profile.handle.toLowerCase());
  // public upstream repos, most-starred first
  const up = {};
  for (const p of outside) if (!p.repository.isPrivate && p.merged) {
    const k = p.repository.nameWithOwner;
    up[k] ??= { stars: p.repository.stargazerCount, merged: 0 };
    up[k].merged++;
  }
  const publicOutside = Object.fromEntries(Object.entries(up).sort((a, b) => b[1].stars - a[1].stars).map(([k, v]) => [k, v.merged]));

  return {
    createdAt: user.createdAt.slice(0, 10),
    followers: user.followers.totalCount,
    publicRepos: user.repositories.totalCount,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
    allTime: { contributions: sum("contributions"), commits: sum("commits"), prs: sum("prs"), reviews: sum("reviews"), issues: sum("issues") },
    yearly,
    recent: {
      contributions: user.contributionsCollection.contributionCalendar.totalContributions,
      activeDays: days.filter((d) => d.contributionCount).length,
      days: days.map((d) => [d.date, d.contributionCount, d.weekday]),
    },
    streak: { longest, current },
    weekday,
    monthly: Object.entries(monthly).sort().slice(-12),
    busiest: { date: busiest.date, count: busiest.contributionCount },
    languages,
    recentRepos,
    latestPush,
    projects,
    pullRequests: { total: totalPRs, merged, outsideRepos: new Set(outside.map((p) => p.repository.nameWithOwner)).size, publicOutside },
  };
}

async function packages(profile) {
  const list = [];
  const npm = await getJSON(`https://registry.npmjs.org/-/v1/search?text=maintainer:${profile.npmUser}&size=50`);
  for (const o of npm.objects) {
    const name = o.package.name;
    let monthly = 0;
    try { monthly = (await getJSON(`https://api.npmjs.org/downloads/point/last-month/${encodeURIComponent(name).replace("%40", "@")}`)).downloads; } catch {}
    list.push({ name, registry: "npm", version: o.package.version, description: o.package.description, monthly, url: `https://www.npmjs.com/package/${name}` });
  }
  for (const p of profile.pypi ?? []) {
    const info = (await getJSON(`https://pypi.org/pypi/${p}/json`)).info;
    let monthly = 0;
    try { monthly = (await getJSON(`https://pypistats.org/api/packages/${p}/recent`)).data.last_month; } catch {}
    list.push({ name: p, registry: "PyPI", version: info.version, description: info.summary, monthly, url: `https://pypi.org/project/${p}/` });
  }
  for (const m of profile.maven ?? []) list.push({ ...m, registry: "Maven", monthly: null });
  return list;
}

async function medium(profile) {
  const xml = await (await fetch(`https://medium.com/feed/@${profile.medium}`, { headers: UA })).text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  const pick = (s, tag) => (s.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`)) ?? [])[1] ?? "";
  const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  return items.slice(0, 4).map((it) => {
    const body = pick(it, "content:encoded");
    const firstP = (body.match(/<p>([\s\S]*?)<\/p>/) ?? [])[1] ?? "";
    return {
      title: plain(pick(it, "title")),
      url: pick(it, "link").split("?")[0],
      date: new Date(pick(it, "pubDate")).toISOString().slice(0, 10),
      description: plain(firstP).slice(0, 220),
    };
  });
}

export async function collect(profile, previous = {}) {
  const token = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) throw new Error("set GITHUB_TOKEN (or GH_TOKEN / PROFILE_TOKEN)");
  const out = { ...previous };
  Object.assign(out, await github(profile, gqlClient(token))); // GitHub is required
  for (const [key, fn] of [["packages", packages], ["posts", medium]]) {
    try { out[key] = await fn(profile); } catch (e) { console.warn(`${key} failed, keeping snapshot: ${e.message}`); }
  }
  out.generatedAt = new Date().toISOString().slice(0, 10);
  return out;
}

export const loadProfile = () => JSON.parse(readFileSync(join(DATA, "profile.json"), "utf8"));
