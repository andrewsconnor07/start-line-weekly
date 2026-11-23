# Start Line Weekly

## Running unattended
- These updates run as scheduled routines with no one watching. Never stop to ask a question or wait for confirmation; make the most reasonable call and keep going.
- If a page won't load or a fact can't be verified, leave that item as it is, note it in the commit message, and move on. Don't stop the whole run.
- Always commit directly to main and push to main. Never create or push to another branch.
- Finish every run with a commit and push, even if only a few things changed. If nothing changed at all, skip the commit (no empty commits) and say so in the run's final summary.

## Sites behind Cloudflare
- USTFCCCA, Athletic.net and RunnerSpace/DyeStat often answer plain fetches and WebFetch with Cloudflare's "Just a moment..." page. At the start of a run, run `bash tools/setup-browser.sh` once, then load those pages with `node tools/fetch.js <url> <out.txt> [links]` and read the saved text.
- USTFCCCA poll articles (ustfccca.org/<year>/<month>/featured/...-national-coaches-poll-week-N) load this way; find the article URL with a web search. The week-by-week poll page and web4.ustfccca.org (meet list, broadcast schedule) stay blocked, so find meets through school athletics schedules and previews, TFRRS, MileSplit and Athletic.net instead.
- If fetch.js still ends on the check page, treat that source as blocked and move on.

## Marquee meets
- Every week, check this list for meets in the coming race week and include each one that is happening, even if no preview has been posted yet. The Wednesday build finds them; the Thursday run checks again for any that were missed. A marquee meet with ranked teams is a strong candidate for that division's Matchup of the week.
- Dates are the 2026 dates (verified). Most meets keep the same weekend each year; confirm the date on the meet's site before relying on it in a new season.
- High school:
  - Roy Griak (MN): Sat Sept 19 (3rd weekend of Sept)
  - Woodbridge Classic (CA): Sat Sept 19 (3rd Saturday of Sept)
  - Desert Twilight (AZ): Fri Sept 25 (last Friday of Sept)
  - Nike Portland XC (OR): Sat Sept 26 (last Saturday of Sept)
  - Bob Firman Invitational (WA, Spokane): Sat Sept 26 (last Saturday of Sept)
  - Rim Rock Classic (KS): Sat Sept 26
  - Great American XC Festival (NC): Sat Oct 3 (1st Saturday of Oct)
  - Nike XC Town Twilight (IN): Fri-Sat Oct 2-3 (1st weekend of Oct)
  - Chile Pepper Festival (AR): Sat Oct 3 (1st Saturday of Oct)
  - Brown Thrush Invitational (KS): Sat Oct 3
  - Clovis Invitational (CA, Woodward Park): Fri-Sat Oct 9-10 (2nd weekend of Oct)
  - Nike Hole in the Wall (WA): Sat Oct 10 (2nd Saturday of Oct)
  - Manhattan Invitational (NY, Van Cortlandt Park): Sat Oct 10 (2nd Saturday of Oct)
  - Mt. SAC Invitational (CA): Fri-Sat Oct 23-24, D1-D2 on Saturday (4th weekend of Oct)
  - Wyoming state championships (Cheyenne): Sat Oct 24
  - South Dakota state championships (Rapid City): Sat Oct 24
  - IHSAA regionals (Indiana, 5 sites): Sat Oct 24
  - Colorado state championships (CHSAA, Norris Penrose Event Center, Colorado Springs): Sat Oct 31
  - IHSAA state finals (Indiana, LaVern Gibson course, Terre Haute): Sat Oct 31
  - Utah state championships (UHSAA, held at Sugar House Park in late Oct in 2025): confirm the 2026 date on the UHSAA site before using it
- College:
  - Roy Griak Invitational: Fri Sept 18
  - Cowboy Jamboree: Sat Sept 26
  - Paul Short Run: Thu-Fri Oct 1-2
  - Joe Piane (Notre Dame): Fri Oct 2
  - Chile Pepper Festival: Sat Oct 3
  - Louisville Classic: Sat Oct 3
  - NCAA D-III Pre-Nationals: Sat Oct 3
  - Nuttycombe Invitational: Fri Oct 9 (one week earlier than its usual mid-October date)
  - Bill Dellinger Invitational: Fri Oct 9
  - NCAA D-II Pre-Nationals: Sun Oct 11
  - NCAA D-I Pre-Nationals: Fri Oct 16
- If a meet on this list is skipped, say why in the run summary (not held this week, cancelled, no ranked teams).
- Each Wednesday in October and November, check the state associations' sites for that week's state championship meets and add any that aren't on this list.

## Choosing meets
- Decide which meets to include, and which gets Matchup of the Week, on three things, never just whether a top-10 team is racing:
  1. Ranked teams: any team in the current national top 25 (USTFCCCA top 30 for college, DyeStat top 25 for high school).
  2. Ranked individuals: any runner in the DyeStat individual top 25, or a college runner who's a top contender (a recent national-level finish, a meet or course record, or Athlete of the Week).
  3. Meet importance: state championships, conference championships, NCAA regionals and championships, high school national championship meets, and marquee invitationals are worth including even with few ranked teams, because people search for their results.
- Every high school state championship meet goes in the meet list for its week, with direct live-results and stream links. A state final with ranked teams or individuals is a strong Matchup of the Week candidate.
- Pick the Matchup of the Week for the biggest head-to-head between ranked teams or individuals, or the most important meet when there's no head-to-head.

## Content rules
- Write meet descriptions, matchup cards, recaps and athlete blurbs as plain statements of who is racing whom and what's at stake. Never tell readers where the information came from or what is missing: no "listed on their schedules", "on the meet's MileSplit attending list", "per Stanford's schedule", "DyeStat's preview says", "entries/lineups have not been posted", "not confirmed", "so they are not counted" or similar. If something isn't known yet, leave it out; a later run adds it once it is known.
- If a ranked team lists two meets on the same day (often a split squad), list it at the bigger, more competitive meet and say nothing about the other one.
- Still state only facts you verified. Keep notes about sources, missing entries or unconfirmed teams in the commit message and run summary, not on the page.
- The header is the sticky navy top bar with two links, This Week and Rankings. No byline there (the credit lives in the footer), and no archive button: the archive link is the "Past weeks →" link at the end of the footer. Keep the `<div class="week">` race-week label in `.mast` updated each week. Rankings live in the right-hand `aside.rail` (id `rankings`); keep updating them through the POLLS array only.
- Never use Watch Athletics (watchathletics.com) as a live stream or Watch link. If no other stream is found, set `watch:null` and leave the Watch button out.
- A meet's results link must never be a site's home page (tfrrs.org, athletic.net, milesplit.com, a timer's home page), and every run must fix any it finds. Find the meet's own page: the host's schedule page ("Live Stats"/"Results" link for that meet), the host's meet-info page, team previews (visiting schools' previews often link "Live Results"), and the timer's meet list (e.g. results.wayzatatiming.com/meet-list, live.gingerbreadtiming.com/meet-list). If no live page is posted yet, use the meet's Athletic.net or MileSplit meet page. This overrides any routine step that says to leave a race-day link as it is.
- Before setting any results or watch link, open it and check that the page shows this year's meet and date. Timers reuse layouts year to year, and a past year's page (e.g. a 2024 event summary) must never go up.
- Every page has the Google Analytics tag (G-VM39PTKQW9) right after the opening `<head>`. Never remove it, and keep it in tools/meet-template.html.
- When a meet has a `section.feature` "Matchup of the week" card, its Results/Watch links must match that meet's entry in MEETS exactly. If you update one, update the other.

## Matchup and meet pages
- Every matchup of the week (each `section.feature` card) has its own page at `/meets/<slug>/`, built from `data/meets/<slug>.json` by `node tools/build-meets.js` (run from the repo root). The script also writes `meets/pages.js` (homepage buttons) and `archive/index.html`. Never hand-edit the generated files; edit the JSON and rerun the script, then commit the JSON and everything it generated.
- Slug: `<year>-<meet-name-in-kebab-case>`, e.g. `2026-ncaa-d1-pre-nationals`. The file name must equal the slug. Set `data-page="<slug>"` on that division's `section.feature` card.
- JSON fields: `slug, lvl (d1|d2|d3|hs), iso (YYYY-MM-DD race date), week (the race-week label, e.g. "Oct 12–18, 2026"), status ("preview"|"final"), name, date, where, headline, summary, lanes [[rank-or-place, name, small text]], results (url), watch [[label, url]], insights []`. Mirror the card: same headline, summary, lanes and links as the homepage card. When a card's links change, update its JSON too and rebuild.
- Wednesday build: for each new matchup card, create its JSON with `status:"preview"` and `insights:[]`. Do NOT delete old JSON files; past weeks stay in the archive.
- Thursday/Friday/Saturday runs: if you change a matchup card's results or watch links, make the same change in its JSON and rebuild.
- Sunday recap: for each matchup that has final results, set `status:"final"`, rewrite headline/summary/lanes to match the final card, switch watch links to replays when found, then rebuild.
- Every meet in the homepage MEETS list also gets its own page at /meets/<meet-name-slug>/, built by `node tools/build-meets.js` from MEETS (saved in data/meet-pages/). Run `node tools/build-meets.js` at the end of EVERY run that changes index.html or data/meets, and commit data/meet-pages/, meets/, archive/, sitemap.xml and robots.txt with it. Never hand-edit those files, and never delete data/meet-pages/ files (they keep past weeks' pages and Google search traffic alive).
- Newsletter signup: every page has a red `a.nlbar` bar above the header and one `section.nl` box (light red-tinted box with a red border and a red "Get the free email →" button), both linking to https://startlineweekly.beehiiv.com/subscribe with UTM tags. Their text comes from `data/newsletter.json` (`bar`, `eyebrow`, `title`, `text`); `node tools/build-meets.js` writes them into every generated page and into index.html (the bar between `<!--nlbar-->` markers, the box replacing the homepage `section.nl`). On the homepage the box sits right under the `a.champ` banner; on hubs it's under the hero, on meet pages after the buttons. Never hand-edit the bar or box in index.html; edit the JSON and rebuild. Don't use Beehiiv's embed script (it can't be styled). Never remove them, and keep exactly one box per page.
- Newsletter slide-in: every page loads /nlpop.js (one `<script defer>` tag in `<head>` between `<!--nlpop-->` markers, added by the build). It slides a small card up from the bottom after 20 seconds, halfway down the page, or right after someone clicks a results/watch link; never on /pickem/, and it stays away 14 days after a close. Its text is `pop` in data/newsletter.json (`eyebrow`, `title`, `text`, `button`); the source is tools/nlpop.js. Never make it a full-screen or on-load pop-up, and never hand-edit /nlpop.js.
- Each Monday (or the Wednesday build), update data/newsletter.json so the bar and box name that Thursday's issue (e.g. "The NCAA Nationals preview hits inboxes Thursday morning."). Keep it to one short sentence.
- Keep the homepage <title> ("Start Line Weekly | Cross Country Live Results, Streams & Rankings"), the canonical link and the meta description inside <head>.
- S/L Insights is paused. Don't run tools/insights.js or fill `insights`; the meet pages don't show them.
- Meet and matchup pages are plain HTML written by `tools/build-meets.js` (the page text, buttons and a "More meets" section are in the HTML itself, with no JavaScript rendering), so Google reads them right away. Every page links to the other meets that week (championship pages: the other championships that same day, plus the hub). Keep it that way: never add client-side rendering to tools/meet-template.html.

## Postseason hub (/championships/)
- `data/championships.json` drives the hub at /championships/ and a meet page for every entry (/meets/<name-slug>/, saved to data/meet-pages/ like MEETS). Edit only the JSON, then run `node tools/build-meets.js`. Never hand-edit anything under championships/.
- Top-level fields: `week`, `title`, `blurb` (one sentence under the title), `stats` ([[lvl, label]] counters in the hero), `seo` (title suffix), `desc` (meta description), `meets`.
- Entry fields: `name, lvl (d1|d2|d3|hs), conf (short badge: "SEC", "Texas"), day (YYYY-MM-DD, first race day), days (optional label for multi-day meets), where, time, why, results, info, watch [[label,url]], recap, top (Don't miss card, keep 4), next (Coming next section), field, picks`. Name high school state meets "<State> <association> State Cross Country Championships" (e.g. "Texas UIL State Cross Country Championships") so two states never share a page.
- `field` (optional) lists everyone in a championship: `[{"h": "Men's teams (32)", "items": ["No. 1 New Mexico · Mountain champion", ...]}, ...]`. The meet page shows it as "The field", with the part before the first " · " in bold, and the hub links to it. `picks` uses the same format for Connor's predictions ("Connor's picks", numbered in order). Only Connor writes picks: never add, reorder or change them in a routine run.
- Past weeks live in `data/championships-archive/<slug>.json` (same format plus `slug`). Each gets its own hub at /championships/<slug>/ and its meet pages link back to it. Never delete archive files.
- Every run Wed–Sat: for each entry racing in the next two days, fill `results` (the live page for this year's meet) and `watch`. The same link rules apply as for MEETS: open the link and check it's this year's meet, never a site's home page, never Watch Athletics. `info` is for a meet-info/schedule page and never replaces `results`.
- Whenever you set a results or watch link for a meet that's in both MEETS and championships.json, set it in both.
- Every run also checks entries that already raced this week: set results to the final results page and add a short recap right away instead of waiting for Sunday.
- Sunday recap: give every entry with final results a `recap` (team champions and individual winners, with points and times), switch `results` to the final results page and `watch` to replays, then rebuild. Change the homepage banner eyebrow to "<dates> · <title> results".
- Rolling to a new week (Monday or the Wednesday build, whichever comes first): copy data/championships.json to data/championships-archive/<year>-<title-slug>.json with a `slug` field and without its `next` entries, then rewrite data/championships.json for the new week (move that week's entries out of `next`, keep later `next` entries, add the new week's meets), update the `a.champ` banner text under `.mast` in index.html, and rebuild. Keep the NCAA Championships entries under `next` until their week.
- Each week, add every high school state final racing that week (check the state associations' sites) and every conference championship. Use the same "why" style as the rest (who's ranked, what's at stake, nothing about sources).

## Nationals Pick'em (/pickem/)
- `data/pickem.json` drives /pickem/, which `node tools/build-meets.js` builds from tools/pickem.html. Fans pick the top 10 teams and top 15 runners for each race and submit to Connor's Google Form (`form`: the formResponse URL and entry ids). Fields: `title, lock (UTC time picks close), lockLabel, form, races [{id, tab, race, page (championship meet slug), teams, ranks, runners [[name, school]]}], expert {raceId: {teams, runners}}`, plus optional `cta` (false hides the pick'em boxes) and `showExpert` (false hides Connor's expert picks everywhere on the site; `expert` stays in the JSON for scoring). Connor turned them off Nov 19; leave `showExpert` as it is.
- The build also shows a "Nationals Pick'em" box on the homepage (right under the `a.champ` banner, above the newsletter box, between `<!--pickem-->` markers), on the hub (above the newsletter box) and on the two championship pages (above the newsletter box), and shows `expert` as "Expert picks: Connor Andrews" on those pages.
- Never change `form` or `expert`: they're Connor's. Never change `lock`.
- `runners` holds every runner from the qualified teams plus the individual qualifiers, ranked by regional finish; the third value is the regional place label (e.g. "MTN 2nd") or "WC" (Connor's wildcard: keep Nick Griggs at No. 15 in D-I men). When the official NCAA D-I and D-III entry lists are posted (TFRRS or NCAA.com), add any entered runner who's missing and remove anyone who isn't entered. A missing runner who skipped regionals (teams rest their stars) goes in among the runners with the same place number as their conference finish, labeled with that finish (e.g. "B12 1st"), and is listed in the run summary for Connor; anyone else missing goes at the end as [name, school], except Nick Griggs if he is entered. Keep the order and labels otherwise, and keep `teams` and `ranks` as they are.
- Monday Nov 23, when the hub rolls to the next week, set `"cta": false`.
- A runner's third value can also be a conference finish (e.g. "ACC 2nd", "B12 4th") for runners who skipped regionals; the list is sorted by that place number.
- A runner entry can carry a third value: a season best (e.g. "23:05.1"), shown in the runner list, or "WC" (Connor's wildcard tag). When adding entries, keep Nick Griggs as ["Nick Griggs","Oregon","WC"] at No. 15 in the D-I men's list unless he isn't in the official entries.

## This week: NCAA Nationals & NXR Weekend (Nov 16–22, 2026)
- The hub was rolled to this week on Monday Nov 16; NCAA Regionals Weekend is archived at /championships/2026-ncaa-regionals-weekend/. The Wednesday Nov 18 build must NOT roll the hub again.
- The NCAA Division I and Division III Championships entries carry `field` (every qualified team with its USTFCCCA ranking and how it qualified, plus the regional champions). Keep the field lists as they are; only fix a team or name if it's wrong. Leave `picks` alone (Connor adds them).
- Wednesday Nov 18 build: homepage MEETS carries D-I nationals, D-III nationals and the NXR meets with exactly the same `name` as in championships.json. Matchup cards: d1 NCAA Division I Championships, d3 NCAA Division III Championships, hs Nike Cross Regionals Northeast. Add any other high school state final racing Nov 19–22 that's missing. Add DyeStat-ranked teams and individuals to each NXR `why` once entries are posted.
- Results and watch links: D-I streams on ESPNU and the ESPN App (find the event's ESPN page and replace the generic espn.com/watch link); D-III streams on NCAA.com (replace the generic NCAA.com link with the event's stream page). Find each championship's live results page (the timer's live page) by Friday. NXR Northeast, South and Southeast have MileSplit placeholders; NXR Northwest and the Massachusetts MIAA meet need results links. Replace placeholders as soon as live pages exist.
- Sunday Nov 22 recap: D-I and D-III recaps name the team champions and runners-up with points, and the individual champions with times. NXR recaps name the individual winners and the teams that qualified for Nike Cross Nationals.
