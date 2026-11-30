// Generates a neofetch-style stats card from live GitHub data.
// Runs daily in .github/workflows/profile.yml (uses GITHUB_TOKEN + GraphQL).
// Locally without a token it falls back to the public REST API (no commit counts).
//   node scripts/stats.mjs dist/stats.svg
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { T, txt, prompt, frame } from "./term.mjs";

const USER = process.env.GH_USER || "7Noble";
const TOKEN = process.env.GITHUB_TOKEN;
const OUT = process.argv[2] || "dist/stats.svg";
const H = { "User-Agent": "profile-stats", ...(TOKEN ? { Authorization: `bearer ${TOKEN}` } : {}) };

async function viaGraphQL() {
  const query = `query($login:String!){ user(login:$login){
    name login createdAt
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC){
      totalCount
      nodes { name stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges { size node { name color } } } }
    }
    contributionsCollection { totalCommitContributions contributionCalendar { totalContributions } }
  } }`;
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...H, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: USER } }),
  });
  const j = await r.json();
  if (!j.data?.user) throw new Error("GraphQL failed: " + JSON.stringify(j.errors ?? j));
  const u = j.data.user;
  // the profile repo itself (scripts in JS) would skew the numbers
  u.repositories.nodes = u.repositories.nodes.filter((r) => r.name.toLowerCase() !== u.login.toLowerCase());
  u.repositories.totalCount = u.repositories.nodes.length;
  const langs = {};
  for (const repo of u.repositories.nodes)
    for (const e of repo.languages.edges) {
      langs[e.node.name] ??= { size: 0, color: e.node.color };
      langs[e.node.name].size += e.size;
    }
  return {
    name: u.name || u.login,
    login: u.login,
    createdAt: u.createdAt,
    followers: u.followers.totalCount,
    repos: u.repositories.totalCount,
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    commits: u.contributionsCollection.totalCommitContributions,
    contribs: u.contributionsCollection.contributionCalendar.totalContributions,
    langs,
  };
}

async function viaREST() {
  const get = async (p) => (await fetch(`https://api.github.com${p}`, { headers: H })).json();
  const u = await get(`/users/${USER}`);
  const repos = (await get(`/users/${USER}/repos?per_page=100`)).filter((r) => !r.fork && r.name.toLowerCase() !== USER.toLowerCase());
  const COLORS = { Go: "#00ADD8", TypeScript: "#3178c6", JavaScript: "#f1e05a", Java: "#b07219", Python: "#3572A5", "C++": "#f34b7d", C: "#555555", CSS: "#563d7c", HTML: "#e34c26" };
  const langs = {};
  for (const r of repos)
    for (const [name, size] of Object.entries(await get(`/repos/${USER}/${r.name}/languages`))) {
      langs[name] ??= { size: 0, color: COLORS[name] || T.dim };
      langs[name].size += size;
    }
  return {
    name: u.name || u.login, login: u.login, createdAt: u.created_at, followers: u.followers,
    repos: repos.length, stars: repos.reduce((a, r) => a + r.stargazers_count, 0),
    prs: null, issues: null, commits: null, contribs: null, langs,
  };
}

const d = TOKEN ? await viaGraphQL() : await viaREST();

// ---- layout ----
const W = 860;
// pixel-art logo, drawn with rects so it's crisp in every font
const LOGO = [
  "##....##",
  "###...##",
  "####..##",
  "##.##.##",
  "##..####",
  "##...###",
  "##....##",
];
const CELL = 13;

const joined = new Date(d.createdAt);
const years = Math.floor((Date.now() - joined) / (365.25 * 864e5));
const fmt = (n) => (n == null ? "n/a" : n.toLocaleString("en-US"));
const total = Object.values(d.langs).reduce((a, l) => a + l.size, 0) || 1;
const top = Object.entries(d.langs).sort((a, b) => b[1].size - a[1].size).slice(0, 6);

const head = `${d.login.toLowerCase()}@github`;
const info = [
  [[head, T.green]],
  [["-".repeat(head.length), T.dim]],
  [["User", T.green], [`:      ${d.name} (@${d.login})`, T.text]],
  [["Uptime", T.green], [`:    ${years} yrs (since ${joined.toLocaleString("en-US", { month: "short", year: "numeric" })})`, T.text]],
  [["Repos", T.green], [`:     ${fmt(d.repos)} public`, T.text], ["   Stars", T.green], [`: ${fmt(d.stars)}`, T.text], ["   Followers", T.green], [`: ${fmt(d.followers)}`, T.text]],
  [["Commits", T.green], [`:   ${fmt(d.commits)} (last 12 months)`, T.text]],
  [["Activity", T.green], [`:  ${fmt(d.contribs)} contributions`, T.text], ["   PRs", T.green], [`: ${fmt(d.prs)}`, T.text]],
  [["Langs", T.green], [":     ", T.text], ...top.slice(0, 4).flatMap(([n, l], i, a) => [[n, l.color || T.text], [` ${l.size / total < 0.01 ? "<1" : ((l.size / total) * 100).toFixed(0)}%${i < a.length - 1 ? "  " : ""}`, T.dim]])],
];

const y0 = T.bar + 30;
const logoX = T.padX + 8;
const infoX = T.padX + 15 * T.cw;
const rowsY = (i) => y0 + T.lh * (i + 1.4);

let body = "";
const [p, pc] = prompt(T.padX, y0);
body += p + txt(T.padX + pc * T.cw, y0, "neofetch", T.text) + "\n";
const logoY = rowsY(1) - T.size;
for (const [color, off] of [["#1a5c0e", 3], [T.green, 0]])
  LOGO.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === "#") body += `<rect x="${logoX + c * CELL + off}" y="${logoY + r * CELL + off}" width="${CELL - 1}" height="${CELL - 1}" fill="${color}"/>`;
    })
  );
body += "\n";
info.forEach((runs, i) => {
  let cx = infoX;
  for (const [s, c] of runs) {
    body += txt(cx, rowsY(i), s, c);
    cx += [...s].length * T.cw;
  }
  body += "\n";
});

// language bar
const barY = rowsY(info.length) - 6;
const barW = W - infoX - T.padX;
let bx = infoX;
for (const [, l] of top) {
  const w = (l.size / total) * barW;
  body += `<rect x="${bx.toFixed(1)}" y="${barY}" width="${Math.max(w, 2).toFixed(1)}" height="8" fill="${l.color || T.dim}"/>`;
  bx += w;
}
// neofetch colour blocks
["#484f58", "#ff7b72", T.green, T.yellow, T.blue, T.purple, T.cyan, T.text].forEach((c, i) => {
  body += `<rect x="${infoX + i * 3 * T.cw}" y="${barY + 18}" width="${3 * T.cw}" height="14" fill="${c}"/>`;
});
const height = barY + 18 + 14 + 26;
const stamp = new Date().toISOString().slice(0, 10);
body += "\n" + `<text x="${W - T.padX}" y="${height - 12}" fill="${T.dim}" class="t" text-anchor="end">updated ${stamp}</text>`;

const svg = frame({
  width: W, height, title: `${head}: ~ — neofetch`, body,
  label: `GitHub stats for ${d.login}: ${d.repos} public repos, ${d.stars} stars, ${fmt(d.commits)} commits in the last year.`,
});
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg);
console.log(`${OUT} written via ${TOKEN ? "GraphQL" : "REST"} — langs: ${top.map(([n]) => n).join(", ")}`);
