// Builds the site's generated pages. Run from the repo root after editing index.html MEETS or any data/meets file:
//   node tools/build-meets.js
// Writes:
//   meets/<slug>/index.html   one page per matchup of the week (data/meets/<slug>.json)
//   meets/<meet>/index.html   one page per meet in the homepage MEETS list (saved to data/meet-pages/<meet>.json,
//                             so past weeks' pages keep rebuilding after MEETS moves on)
//   meets/pages.js            matchup-page list used by the homepage buttons
//   championships/index.html + meet pages from data/championships.json (if present)
//   archive/index.html, sitemap.xml, robots.txt
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), dir = path.join(root, "data/meets"), pdir = path.join(root, "data/meet-pages");
const SITE = "https://startlineweekly.com";
let tpl = fs.readFileSync(path.join(__dirname, "meet-template.html"), "utf8");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const strip = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&rsquo;/g, "’").replace(/&ndash;/g, "–");
const slugify = s => strip(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Sept: 9, Oct: 10, Nov: 11, Dec: 12 };
const FULLMON = ["", "Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const longDate = iso => { const [y, m, d] = iso.split("-").map(Number); return `${FULLMON[m]} ${d}, ${y}`; };

// ---- newsletter (data/newsletter.json) ----
// One red bar above the header on every page, plus one signup box per page. Edit the JSON each week to name that
// week's issue; the build writes it into every generated page and into index.html.
const nlFile = path.join(root, "data/newsletter.json");
const NL = Object.assign({ bar: "The weekend's races, in your inbox every Thursday", eyebrow: "Free · Every Thursday",
  title: "The weekend's races, in your inbox", text: "The biggest meets, matchups, rankings and live links before every race weekend." },
  fs.existsSync(nlFile) ? JSON.parse(fs.readFileSync(nlFile, "utf8")) : {});
const NL_URL = c => `https://startlineweekly.beehiiv.com/subscribe?utm_source=startlineweekly&amp;utm_medium=site&amp;utm_campaign=${c}`;
const NL_BAR = `<a class="nlbar" href="${NL_URL("topbar")}" target="_blank" rel="noopener">${esc(NL.bar)} <b>Get it free →</b></a>`;
// Newsletter slide-in: tools/nlpop.js -> /nlpop.js (text from NL.pop), loaded by every page with one <script defer> tag in <head>.
const POP = Object.assign({ eyebrow: "Free · Every Thursday", title: "Never miss a big race", text: "Every big meet's live results and streams, in your inbox before the weekend.", button: "Get the free email →" }, NL.pop || {});
POP.url = NL_URL("popup").replace(/&amp;/g, "&");
const POP_TAG = '<!--nlpop--><script src="/nlpop.js" defer></script><!--/nlpop-->';
const addPop = h => h.replace(/<!--nlpop-->[\s\S]*?<!--\/nlpop-->/, "").replace("</head>", POP_TAG + "</head>");
fs.writeFileSync(path.join(root, "nlpop.js"), fs.readFileSync(path.join(root, "tools/nlpop.js"), "utf8").replace("{{CFG}}", () => JSON.stringify(POP)));
// ---- pick'em (data/pickem.json) ----
// /pickem/ page: fans pick top 10 teams + top 15 runners per race and submit to a Google Form. `expert` holds
// Connor's picks per race id; they also show on the matching championship meet pages (`page` = meet slug).
const pkFile = path.join(root, "data/pickem.json");
const PK = fs.existsSync(pkFile) ? JSON.parse(fs.readFileSync(pkFile, "utf8")) : null;
const PK_ON = !!(PK && PK.cta !== false);
const PK_XP = !!(PK && PK.showExpert !== false); // false hides Connor's picks on the site (kept in the JSON for scoring)
const PK_CTA = PK_ON ? `<a class="pkcta" href="/pickem/" style="display:grid;gap:4px;text-decoration:none;background:var(--navy);color:#fff;border-left:8px solid var(--red);padding:16px 18px;margin:0 0 18px"><span style="font:500 12px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#FF8A99">${esc(PK.ctaEyebrow || "Free to play · Leaderboard Sunday")}</span><b style="font:700 clamp(20px,2.6vw,26px)/1.1 var(--display);text-transform:uppercase">${esc(PK.ctaTitle || PK.title)}</b><span style="color:var(--on-navy-muted)">${esc(PK.ctaText || "Pick the top 10 teams and top 15 runners. Think you know cross country? Make your picks →")}</span></a>` : "";
const expertFor = slug => {
  if (!PK || !PK.expert || !PK_XP) return null;
  const out = [];
  for (const r of PK.races.filter(r => r.page === slug)) {
    const e = PK.expert[r.id] || {}, sex = /Women/.test(r.tab) ? "Women's" : "Men's";
    if (e.teams && e.teams.length) out.push({ h: `${sex} top 10 teams`, items: e.teams });
    if (e.runners && e.runners.length) out.push({ h: `${sex} top ${e.runners.length} runners`, items: e.runners.map(x => `${x[0]} · ${x[1]}`) });
  }
  return out.length ? out : null;
};
tpl = addPop(tpl).replace(/<!--nlbar-->[\s\S]*?<!--\/nlbar-->\n?/, "").replace('<header class="top">', `<!--nlbar-->${NL_BAR}<!--/nlbar-->\n<header class="top">`);

// ---- homepage data (MEETS) ----
const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
const yr = (home.match(/Race Week[^<]*?(\d{4})/) || [])[1] || String(new Date().getFullYear());
const week = ((home.match(/<b>(Race Week[^<]*)<\/b>/) || [])[1] || "").replace(/^Race Week\s*·\s*/, "");
let MEETS = [];
try {
  const a = home.indexOf("// ---- Weekly data"), b = home.indexOf("const POLLS");
  MEETS = vm.runInNewContext(home.slice(a, b) + "\n;MEETS", {});
} catch (e) { console.warn("build-meets: could not read MEETS from index.html (" + e.message + "); keeping existing meet pages"); }
fs.mkdirSync(pdir, { recursive: true });
const watchList = m => [[m.watchNote || "Live stream", m.watch], [m.watch2Note || "Live stream", m.watch2]].filter(w => w[1]);
for (const m of MEETS) {
  if (!m || !m.name || !MON[m.m]) continue;
  const iso = `${yr}-${String(MON[m.m]).padStart(2, "0")}-${String(m.d).padStart(2, "0")}`;
  const lvl = (m.d1Ranked && m.div !== "hs") ? "d1" : m.div;
  const rec = { slug: slugify(m.name), kind: "meet", lvl, iso, week, name: strip(m.name), date: longDate(iso), where: m.where,
    headline: strip(m.name), summary: m.recap ? "Final: " + m.recap : m.why, status: m.recap ? "final" : "preview",
    results: m.results || null, watch: watchList(m), lanes: [] };
  fs.writeFileSync(path.join(pdir, rec.slug + ".json"), JSON.stringify(rec, null, 1) + "\n");
}

// ---- championship week (data/championships.json) ----
// One entry per conference / state championship. Each gets a meet page (saved to data/meet-pages/ like MEETS, so it
// stays live after the week ends) and the whole list becomes the /championships/ hub.
// Past weeks live in data/championships-archive/<slug>.json (same format plus a "slug") and get their own hub at
// /championships/<slug>/, so last week's hub keeps its Google traffic after /championships/ moves on.
const chFile = path.join(root, "data/championships.json"), chArchDir = path.join(root, "data/championships-archive");
const CH = fs.existsSync(chFile) ? JSON.parse(fs.readFileSync(chFile, "utf8")) : null;
const CHA = fs.existsSync(chArchDir) ? fs.readdirSync(chArchDir).filter(f => f.endsWith(".json")).map(f => {
  const a = JSON.parse(fs.readFileSync(path.join(chArchDir, f), "utf8")); a.slug = a.slug || f.replace(/\.json$/, ""); return a; }).sort((a, b) => a.slug.localeCompare(b.slug)) : [];
if (CH) CH.hub = "/championships/";
for (const a of CHA) a.hub = `/championships/${a.slug}/`;
for (const W of CHA.concat(CH ? [CH] : [])) for (const m of W.meets) {
  if (W !== CH && m.next) continue;   // an archived week's "coming next" entries belong to later weeks
  const rec = { slug: slugify(m.name), kind: "meet", lvl: m.lvl, iso: m.day, week: W.week, name: strip(m.name), date: longDate(m.day),
    where: m.where, headline: strip(m.name), status: m.recap ? "final" : "preview",
    summary: m.recap ? "Final: " + m.recap : ([m.why, m.days, m.time].filter(Boolean).join(" · ") || `${strip(m.name)}, ${longDate(m.day)}, in ${m.where.split(" · ")[0]}.`),
    results: m.results || null, info: m.info || null, watch: m.watch || [], lanes: m.lanes || [], hub: W.hub, hubTitle: W.title,
    ...(m.field ? { field: m.field } : {}), ...((m.picks && m.picks.length) || expertFor(slugify(m.name)) ? { picks: (m.picks && m.picks.length) ? m.picks : expertFor(slugify(m.name)) } : {}) };
  fs.writeFileSync(path.join(pdir, rec.slug + ".json"), JSON.stringify(rec, null, 1) + "\n");
}

// ---- matchup pages ----
const meets = fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => {
  const m = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  if (m.slug !== f.replace(/\.json$/, "")) throw new Error(`${f}: slug must match the file name`);
  for (const k of ["lvl", "iso", "week", "name", "date", "where", "headline", "summary", "status"]) if (m[k] == null) throw new Error(`${f}: missing ${k}`);
  return m;
}).sort((a, b) => b.iso.localeCompare(a.iso) || a.lvl.localeCompare(b.lvl));
const pages = fs.readdirSync(pdir).filter(f => f.endsWith(".json")).map(f => JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8")));

// Newsletter signup: on-brand box linking to the Beehiiv signup page (Beehiiv's embed form can't be styled)
const NL_BOX = where => `<section class="nl" aria-label="Newsletter"><div><span class="eyebrow">✉ ${esc(NL.eyebrow)}</span><b>${esc(NL.title)}</b><small>${esc(NL.text)}</small></div><a class="nl-go" href="${NL_URL(where)}" target="_blank" rel="noopener">Get the free email →</a></section>`;

// Championship entries can carry `field` (every qualified team / individual) and `picks` (Connor's predictions),
// each a list of {h, items}. Items written "Team · note" show the part before the first " · " in bold.
const FLD_CSS = `<style>.fld h2{margin:0}.fld .fg{margin-top:18px}.fld h3{font:500 12px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--red-ink);margin:0 0 6px}
.fld ol{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:0 22px}
.fld li{font-size:15px;line-height:1.4;padding:8px 0;border-bottom:1px solid var(--line)}.fld li .n{display:inline-block;min-width:28px;font:700 15px var(--display);color:var(--red-ink)}
.fld li small{color:var(--muted);font-size:14px}.fld.picks{background:var(--surface);border:1px solid var(--line);border-top:6px solid var(--red);padding:18px}</style>`;
const fitem = (x, i, num) => { const k = x.indexOf(" · "); const a = k < 0 ? x : x.slice(0, k), b = k < 0 ? "" : x.slice(k + 3);
  return `<li>${num ? `<span class="n">${i + 1}</span>` : ""}<b>${esc(a)}</b>${b ? ` <small>· ${esc(b)}</small>` : ""}</li>`; };
const fgroups = (gs, num) => gs.filter(g => g && g.items && g.items.length).map(g => `<div class="fg"><h3>${esc(g.h)}</h3><ol>${g.items.map((x, i) => fitem(x, i, num)).join("")}</ol></div>`).join("");
const fieldHtml = m => {
  const pk = (m.picks || []).filter(g => g && g.items && g.items.length), fl = (m.field || []).filter(g => g && g.items && g.items.length);
  if (!pk.length && !fl.length) return "";
  return FLD_CSS + (pk.length ? `<section class="fld picks" aria-labelledby="picks"><h2 id="picks">Expert picks: Connor Andrews</h2>${fgroups(pk, true)}${PK_ON ? `<p style="margin:14px 0 0"><a href="/pickem/" style="font-weight:700;color:var(--red-ink)">Think you can beat him? Make your picks →</a></p>` : ""}</section>` : "")
    + (fl.length ? `<section class="fld" aria-labelledby="field"><h2 id="field">The field</h2>${fgroups(fl, false)}</section>` : "");
};

// Page body is written into the HTML at build time (no client-side rendering), so search engines see it right away.
const LVN = { d1: "Division I", d2: "Division II", d3: "Division III", hs: "High school" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayName = iso => { const d = new Date(iso + "T12:00:00Z"); return `${DAYS[d.getUTCDay()]}, ${FULLMON[d.getUTCMonth() + 1]} ${d.getUTCDate()}`; };
const hubName = m => esc(m.hubTitle || "Championship Week");
const city = w => strip(w).split("·")[0].trim();
let ALL = [];
function related(m) {
  const key = x => strip(x.name).toLowerCase();
  const seen = new Set([key(m)]), others = [];
  // one card per meet: a meet page wins over a matchup page with the same meet name
  for (const x of ALL.filter(x => x.slug !== m.slug && x.week === m.week).sort((a, b) => (a.kind === "meet" ? 0 : 1) - (b.kind === "meet" ? 0 : 1)))
    if (!seen.has(key(x))) { seen.add(key(x)); others.push(x); }
  let list, head;
  if (m.hub) { list = others.filter(x => x.hub && x.iso === m.iso); head = `More ${dayName(m.iso)} championships`; }
  else { list = others; head = "More meets this week"; }
  list = list.sort((a, b) => (a.lvl === m.lvl ? 0 : 1) - (b.lvl === m.lvl ? 0 : 1) || a.iso.localeCompare(b.iso) || a.name.localeCompare(b.name)).slice(0, 12);
  if (!list.length && !m.hub) return "";
  return `<section aria-labelledby="more" style="margin-top:10px"><h2 id="more">${esc(head)}</h2>`
    + (list.length ? `<div class="grid" style="margin-top:12px">${list.map(x => `<a class="card" style="text-decoration:none" href="/meets/${x.slug}/"><h3>${LVN[x.lvl] || ""} · ${esc(x.date)}${x.status === "final" ? " · Final" : ""}</h3><p><b>${esc(strip(x.name))}</b></p><p class="meta">${esc(city(x.where))}</p></a>`).join("")}</div>` : "")
    + (m.hub ? `<p style="margin:14px 0 0"><a href="${m.hub}" style="font-weight:700;color:var(--red-ink)">See every ${hubName(m)} meet →</a></p>` : "")
    + `</section>`;
}
function body(m) {
  const fin = m.status === "final";
  const eyebrow = m.kind === "meet" ? LVN[m.lvl] : LVN[m.lvl] + " matchup of the week";
  const lanes = m.lanes && m.lanes.length ? `<div class="lanes" aria-label="${fin ? "Results" : "Ranked teams entered"}">${m.lanes.map(l => `<div class="lane"><span class="rk">${l[0]}</span><span><b>${l[1]}</b><small>${l[2] || ""}</small></span></div>`).join("")}</div>` : "";
  const btns = (m.results ? `<a class="res" href="${esc(m.results)}" target="_blank" rel="noopener"><span class="dot"></span>${fin ? "Final results" : "Live results"}</a>` : "")
    + (m.watch || []).map(w => `<a href="${esc(w[1])}" target="_blank" rel="noopener">Watch · ${w[0]}</a>`).join("")
    + (m.info ? `<a href="${esc(m.info)}" target="_blank" rel="noopener">Meet info</a>` : "");
  return `<section class="hero"><div class="eyebrow">${eyebrow} · ${m.date}</div>
<h1>${m.headline}${fin ? '<span class="status">Final</span>' : ""}</h1>
<div class="meta">${m.name} · ${m.where}</div><p class="sum">${m.summary}</p>${m.hub ? `<p style="margin:14px 0 0"><a href="${m.hub}" style="font-weight:700;color:var(--red-ink)">← All ${hubName(m)} meets</a></p>` : ""}</section>
${lanes}${btns ? `<div class="btns">${btns}</div>` : ""}
${PK_ON && PK.races.some(r => r.page === m.slug) ? PK_CTA : ""}
${NL_BOX("meet-page")}
${fieldHtml(m)}
${related(m)}`;
}

function render(m, matchup) {
  const y = m.iso.slice(0, 4), fin = m.status === "final", name = strip(m.name);
  const title = fin ? `${name} ${y} Results | Start Line Weekly`
                    : `${name} ${y} Live Results & Stream | Start Line Weekly`;
  const desc = (fin ? "" : `Live results and stream links for the ${y} ${name}, ${longDate(m.iso)}. `) + strip(m.summary);
  const canon = `${SITE}/meets/${m.slug}/`;
  const ld = { "@context": "https://schema.org", "@type": "SportsEvent", name: `${y} ${name.replace(/^The /, "")}`, sport: "Cross country running",
    startDate: m.iso, eventStatus: "https://schema.org/EventScheduled", url: canon,
    location: { "@type": "Place", name: strip(m.where).split("·").slice(-1)[0].trim(), address: strip(m.where).split("·")[0].trim() } };
  return tpl.replaceAll("{{TITLE}}", esc(title)).replaceAll("{{OGTITLE}}", esc(matchup ? strip(m.headline) : `${name} ${y}`))
    .replaceAll("{{DESC}}", esc(desc.slice(0, 300))).replaceAll("{{CANON}}", canon).replaceAll("{{SLUG}}", m.slug)
    .replace("{{LD}}", `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`)
    .replace("{{BODY}}", () => body(m));
}
const write = (slug, html) => { const out = path.join(root, "meets", slug); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "index.html"), html); };
const taken = new Set(meets.map(m => m.slug));
ALL = meets.concat(pages.filter(m => !taken.has(m.slug)));
for (const m of meets) write(m.slug, render(m, true));
for (const m of pages) if (!taken.has(m.slug)) write(m.slug, render(m, false));

fs.writeFileSync(path.join(root, "meets/pages.js"), "// generated by tools/build-meets.js\nwindow.SLW_PAGES=" + JSON.stringify(meets.map(m => ({ slug: m.slug, lvl: m.lvl, week: m.week, status: m.status, ins: !!(m.insights && m.insights.length) }))) + ";\n");

// ---- archive ----
const LV = { d1: "D-I", d2: "D-II", d3: "D-III", hs: "High school" }, weeks = [...new Set(meets.map(m => m.week))];
const head = tpl.split("<main")[0].replaceAll("{{TITLE}}", "Archive: Past Matchups of the Week | Start Line Weekly").replaceAll("{{OGTITLE}}", "Start Line Weekly archive")
  .replaceAll("{{DESC}}", "Every Start Line Weekly matchup of the week, with their results.").replaceAll("{{CANON}}", `${SITE}/archive/`).replace("{{LD}}", "");
const arch = head + `<main><h1>Archive</h1><p class="meta">Every matchup of the week, with their final results.</p>`
  + weeks.map(w => `<section style="margin-top:24px"><h2>${esc(w)}</h2><div class="grid" style="margin-top:12px">` + meets.filter(m => m.week === w).sort((a, b) => "d1d2d3hs".indexOf(a.lvl) - "d1d2d3hs".indexOf(b.lvl)).map(m =>
    `<a class="card" style="text-decoration:none" href="/meets/${m.slug}/"><h3>${LV[m.lvl]} · ${esc(m.date)}${m.status === "final" ? " · Final" : ""}</h3><p><b>${esc(strip(m.headline))}</b></p><p class="meta">${esc(m.name)}</p></a>`).join("") + `</div></section>`).join("")
  + `</main><footer>Start Line Weekly is built and edited by Connor Andrews.</footer></div></body></html>\n`;
fs.mkdirSync(path.join(root, "archive"), { recursive: true }); fs.writeFileSync(path.join(root, "archive/index.html"), arch);

// ---- championship hubs ----
function renderHub(CH, outRel, canon, earlier, earlierLabel) {
  const DAYN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dayLabel = iso => { const d = new Date(iso + "T12:00:00Z"); return `${DAYN[d.getUTCDay()]}, ${FULLMON[d.getUTCMonth() + 1]} ${d.getUTCDate()}`; };
  const shortDay = iso => { const d = new Date(iso + "T12:00:00Z"); return `${DAYN[d.getUTCDay()].slice(0, 3)} ${FULLMON[d.getUTCMonth() + 1].replace(".", "")} ${d.getUTCDate()}`; };
  const SH = { d1: "D-I", d2: "D-II", d3: "D-III", hs: "High school" };
  const btns = m => {
    const b = [];
    if (m.results) b.push(`<a class="res" href="${esc(m.results)}" target="_blank" rel="noopener"><span class="dot"></span>${m.recap ? "Final results" : "Live results"}</a>`);
    for (const w of (m.watch || [])) b.push(`<a href="${esc(w[1])}" target="_blank" rel="noopener">Watch · ${esc(w[0])}</a>`);
    if (m.info) b.push(`<a href="${esc(m.info)}" target="_blank" rel="noopener">Meet info</a>`);
    if (!b.length) b.push(`<a href="/meets/${slugify(m.name)}/">Meet page →</a>`);
    return b.join("");
  };
  const fieldLink = m => (m.field && m.field.length) || (m.picks && m.picks.length) ? `<p class="why" style="margin-top:8px"><a href="/meets/${slugify(m.name)}/#${m.picks && m.picks.length ? "picks" : "field"}" style="font-weight:700;color:var(--red-ink)">${m.picks && m.picks.length ? "Expert picks + every qualified team" : "Every qualified team"} →</a></p>` : "";
  const row = m => `<article class="cm" data-lvl="${m.lvl}"><div class="cf">${esc(m.conf)}</div><div class="cb">
<h3><a href="/meets/${slugify(m.name)}/">${esc(strip(m.name))}</a>${m.recap ? '<span class="fin">Final</span>' : ""}</h3>
<div class="meta">${esc(m.where)}${m.days ? " · " + esc(m.days) : ""}${m.time ? " · " + esc(m.time) : ""}</div>
${m.recap ? `<p class="why"><b>Final:</b> ${esc(m.recap)}</p>` : m.why ? `<p class="why">${esc(m.why)}</p>` : ""}${fieldLink(m)}</div><div class="ca">${btns(m)}</div></article>`;
  const now = CH.meets.filter(m => !m.next), next = CH.meets.filter(m => m.next);
  const days = [...new Set(now.map(m => m.day))].sort();
  const cnt = l => now.filter(m => m.lvl === l).length;
  const stats = (CH.stats || [["d1", "D-I meets"], ["d2", "D-II meets"], ["d3", "D-III meets"], ["hs", "high school state finals"]]).filter(([l]) => cnt(l)).map(([l, t]) => `<span><b>${cnt(l)}</b> ${t}</span>`).join("");
  const tops = now.filter(m => m.top);
  const lvls = ["d1", "d2", "d3", "hs"];
  const group = (list) => lvls.map(l => { const g = list.filter(m => m.lvl === l); return g.length ? `<div class="lg" data-lvl="${l}"><h3 class="gh"><b>${SH[l]}</b>${g.length}</h3>${g.map(row).join("")}</div>` : ""; }).join("");
  const css = `<style>
.chero{background:var(--navy);color:var(--on-navy);border-top:6px solid var(--red);padding:28px 24px}
.chero .eyebrow{color:#FF8A99}.chero h1{color:#fff}.chero p{max-width:66ch;margin:8px 0 0;color:var(--on-navy-muted)}
.stats{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:16px;font:500 13px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--on-navy-muted)}
.stats b{font:700 26px var(--display);color:#fff;margin-right:6px;vertical-align:-3px}
.jump{display:flex;flex-wrap:wrap;gap:8px}
.jump a,.cfil button{font:700 14px var(--body);padding:9px 14px;border:2px solid var(--rule);border-radius:4px;background:var(--surface);color:var(--ink);text-decoration:none;cursor:pointer}
.cfil{display:flex;flex-wrap:wrap;gap:8px}
.cfil button[aria-pressed="true"]{background:var(--navy);border-color:var(--navy);color:#fff}
.tops{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px}
.top4{background:var(--surface);border:1px solid var(--line);border-top:6px solid var(--red);padding:18px;display:flex;flex-direction:column;gap:8px;min-width:0}
.top4 h3{font:700 24px/1.05 var(--display);text-transform:uppercase;margin:0}.top4 h3 a{text-decoration:none}
.top4 p{margin:0;font-size:15px}.top4 .btns{margin-top:auto}
.day h2{border-bottom:4px solid var(--rule);padding-bottom:6px;margin-bottom:4px;scroll-margin-top:80px}
.gh{display:flex;justify-content:space-between;font:500 12px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin:18px 0 8px}
.gh b{color:var(--red-ink)}
.cm{display:grid;grid-template-columns:110px 1fr auto;gap:14px;align-items:start;background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--rule);padding:14px 16px;margin-bottom:8px}
.cf{font:700 17px/1.1 var(--display);text-transform:uppercase;color:var(--red-ink);overflow-wrap:anywhere}
.cb{min-width:0}.cb h3{margin:0 0 2px;font:700 17px/1.3 var(--body)}.cb h3 a{text-decoration:none}.cb h3 a:hover{text-decoration:underline;text-decoration-color:var(--red)}
.cb .meta{font-size:14px}.why{margin:6px 0 0;font-size:15px}
.fin{display:inline-block;font:500 11px var(--mono);letter-spacing:.1em;text-transform:uppercase;padding:2px 7px;border-radius:3px;background:var(--red);color:#fff;margin-left:8px;vertical-align:2px}
.ca{display:flex;flex-direction:column;gap:6px;min-width:150px}
.ca a{display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;font:700 13px var(--body);padding:9px 12px;border-radius:4px;border:2px solid var(--ink);white-space:nowrap}
.ca a.res{background:var(--red);border-color:var(--red);color:#fff}
@media (max-width:700px){.cm{grid-template-columns:1fr}.ca{flex-direction:row;flex-wrap:wrap;min-width:0}.ca a{flex:1}.chero{padding:22px 16px}}
</style>`;
  const ttl = `${CH.title} ${CH.week.slice(-4)}: ${CH.seo || "Conference & State Cross Country Live Results"} | Start Line Weekly`;
  const dsc = CH.desc || `Live results and streams for every ${CH.week} cross country championship: ${now.map(m => m.conf).slice(0, 8).join(", ")} and more.`;
  const hhead = tpl.split("<main")[0].replaceAll("{{TITLE}}", esc(ttl)).replaceAll("{{OGTITLE}}", esc(`${CH.title} · Start Line Weekly`))
    .replaceAll("{{DESC}}", esc(dsc.slice(0, 300))).replaceAll("{{CANON}}", canon).replace("{{LD}}", "");
  const html = hhead + `<main style="display:grid;gap:24px">${css}
<section class="chero"><div class="eyebrow">${esc(CH.week)}</div><h1>${esc(CH.title)}</h1>
<p>${esc(CH.blurb || "This week's championships, with live results and streams in one place.")}</p>
<div class="stats">${stats}</div></section>
${outRel === "championships" ? PK_CTA : ""}
${NL_BOX("hub")}
${tops.length ? `<section aria-labelledby="dm"><h2 id="dm" style="margin-bottom:12px">Don't miss</h2><div class="tops">${tops.map(m => `<div class="top4" data-lvl="${m.lvl}"><div class="eyebrow">${shortDay(m.day)} · ${SH[m.lvl]}</div><h3><a href="/meets/${slugify(m.name)}/">${esc(strip(m.name))}</a></h3><div class="meta">${esc(m.where.split(" · ")[0])}${m.time ? " · " + esc(m.time) : ""}</div><p>${esc(m.recap ? "Final: " + m.recap : m.why)}</p>${fieldLink(m)}<div class="btns">${btns(m)}</div></div>`).join("")}</div></section>` : ""}
<nav class="jump" aria-label="Jump to day">${days.map(d => `<a href="#d-${d}">${shortDay(d)}</a>`).join("")}${next.length ? `<a href="#next">Coming next</a>` : ""}</nav>
<nav class="cfil" aria-label="Filter by level"><button type="button" data-f="all" aria-pressed="true">All</button>${lvls.filter(cnt).map(l => `<button type="button" data-f="${l}" aria-pressed="false">${SH[l]}</button>`).join("")}</nav>
${days.map(d => `<section class="day" id="d-${d}"><h2>${dayLabel(d)}</h2>${group(now.filter(m => m.day === d))}</section>`).join("")}
${next.length ? `<section class="day" id="next"><h2>Coming next</h2>${[...new Set(next.map(m => m.day))].sort().map(d => `<h3 class="gh"><b>${dayLabel(d)}</b></h3>` + next.filter(m => m.day === d).map(row).join("")).join("")}</section>` : ""}
${earlier.length ? `<section aria-labelledby="earlier"><h2 id="earlier" style="margin-bottom:12px">${earlierLabel}</h2><div class="jump">${earlier.map(a => `<a href="${a.hub}">${esc(a.title)} · ${esc(a.week)}</a>`).join("")}</div></section>` : ""}
</main><footer>Start Line Weekly is built and edited by Connor Andrews. Results and streams link out to the meet's official timer or broadcaster. <a href="/archive/">Past weeks →</a></footer></div>
<script>
document.querySelectorAll(".cfil button").forEach(b=>b.addEventListener("click",()=>{const f=b.dataset.f;
document.querySelectorAll(".cfil button").forEach(x=>x.setAttribute("aria-pressed",x===b));
document.querySelectorAll(".lg,.top4").forEach(el=>el.hidden=!(f==="all"||el.dataset.lvl===f));
document.querySelectorAll(".day:not(#next)").forEach(s=>s.hidden=![...s.querySelectorAll(".lg")].some(g=>!g.hidden));}));
</script></body></html>
`;
  fs.mkdirSync(path.join(root, outRel), { recursive: true }); fs.writeFileSync(path.join(root, outRel, "index.html"), html);
}
if (CH) renderHub(CH, "championships", `${SITE}/championships/`, CHA.slice().reverse(), "Earlier this postseason");
for (const a of CHA) renderHub(Object.assign({}, a, { meets: a.meets.filter(m => !m.next) }), `championships/${a.slug}`, `${SITE}${a.hub}`, CH ? [CH] : [], "This week");

// ---- pick'em page ----
if (PK) {
  const frag = fs.readFileSync(path.join(__dirname, "pickem.html"), "utf8");
  const li = (a, b) => `<li>${esc(a)}${b ? ` <small>· ${esc(b)}</small>` : ""}</li>`;
  const xp = PK.races.map(r => { const e = PK.expert[r.id] || {}; if (!(e.teams || []).length && !(e.runners || []).length) return "";
    return `<details${r === PK.races[0] ? " open" : ""}><summary>${esc(r.tab)}</summary>${(e.teams || []).length ? `<h4>Top 10 teams</h4><ol>${e.teams.map(t => li(t)).join("")}</ol>` : ""}${(e.runners || []).length ? `<h4>Top ${e.runners.length} runners</h4><ol>${e.runners.map(x => li(x[0], x[1])).join("")}</ol>` : ""}</details>`; }).join("");
  const expertHtml = xp ? `<div class="xp">${xp}</div>` : `<p class="meta">Connor's picks drop before the races. Make yours now, then come back and compare.</p>`;
  const ptitle = `${PK.seoTitle || "NCAA Cross Country Nationals Pick'em 2026"} | Start Line Weekly`;
  const pdesc = PK.desc || "Pick the top 10 teams and top 15 runners for the 2026 NCAA D-I and D-III cross country championships and climb the leaderboard.";
  const phead = tpl.split("<main")[0].replaceAll("{{TITLE}}", esc(ptitle)).replaceAll("{{OGTITLE}}", esc(PK.title)).replaceAll("{{DESC}}", esc(pdesc))
    .replaceAll("{{CANON}}", `${SITE}/pickem/`).replace("{{LD}}", "");
  const pbody = (PK_XP ? frag : frag.replace(/<section class="pk-sec" aria-labelledby="xp-h">[\s\S]*?<\/section>/, "")).replace("{{EXPERT}}", () => expertHtml).replace("{{LOCK}}", () => esc(PK.lockLabel || ""))
    .replace("{{DATA}}", () => JSON.stringify({ lock: PK.lock, lockLabel: PK.lockLabel, form: PK.form, races: PK.races.map(r => ({ id: r.id, tab: r.tab, race: r.race, teams: r.teams, ranks: r.ranks, runners: r.runners, listLabel: r.listLabel || "" })) }).replace(/</g, "\\u003c"));
  fs.mkdirSync(path.join(root, "pickem"), { recursive: true });
  fs.writeFileSync(path.join(root, "pickem/index.html"), phead + `<main style="display:grid;gap:24px">${pbody}</main><footer>Start Line Weekly is built and edited by Connor Andrews. <a href="/archive/">Past weeks →</a></footer></div></body></html>\n`);
}

// ---- homepage newsletter bar + box (index.html) ----
{ const hp = path.join(root, "index.html"); let H = fs.readFileSync(hp, "utf8"); const H0 = H;
  H = addPop(H).replace(/<!--nlbar-->[\s\S]*?<!--\/nlbar-->\n?/, "").replace('<header class="top">', `<!--nlbar-->${NL_BAR}<!--/nlbar-->\n<header class="top">`);
  H = H.replace(/<section class="nl"[\s\S]*?<\/section>/, () => NL_BOX("homepage"));
  H = H.replace(/<!--pickem-->[\s\S]*?<!--\/pickem-->\n?/, "");
  if (PK_CTA) H = H.replace(/(<section class="nl"[\s\S]*?<\/section>)/, (m0) => `<!--pickem-->${PK_CTA}<!--/pickem-->\n${m0}`);
  if (H !== H0) fs.writeFileSync(hp, H); }

// ---- sitemap + robots ----
const today = new Date().toISOString().slice(0, 10);
const urls = [[`${SITE}/`, today, "daily"], [`${SITE}/archive/`, today, "weekly"]].concat(CH ? [[`${SITE}/championships/`, today, "daily"]] : []).concat(CHA.map(a => [`${SITE}${a.hub}`, today, "monthly"])).concat(PK ? [[`${SITE}/pickem/`, today, "daily"]] : [])
  .concat(fs.readdirSync(path.join(root, "meets"), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => {
    const f = path.join(root, "meets", d.name, "index.html"); return [`${SITE}/meets/${d.name}/`, fs.statSync(f).mtime.toISOString().slice(0, 10), "weekly"];
  }));
fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + urls.map(([u, d, c]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod><changefreq>${c}</changefreq></url>`).join("\n") + `\n</urlset>\n`);
fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`built ${meets.length} matchup pages, ${pages.length} meet pages, ${CH ? `championship hub (+${CHA.length} past), ` : ""}archive, sitemap (${urls.length} URLs)`);
