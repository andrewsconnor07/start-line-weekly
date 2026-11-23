/* Newsletter slide-in. tools/build-meets.js copies this to /nlpop.js and fills CFG from data/newsletter.json (`pop`).
   Shows a small card at the bottom after 20 seconds, after scrolling halfway, or right after a results/watch click.
   Never covers the page, never shows on /pickem/, and stays hidden for 14 days after a close (forever after a subscribe click). */
(function () {
  var CFG = {"eyebrow":"Free · Every Thursday","title":"Never miss a big race","text":"Every big meet's live results and streams, in your inbox before the weekend.","button":"Get the free email →","url":"https://startlineweekly.beehiiv.com/subscribe?utm_source=startlineweekly&utm_medium=site&utm_campaign=popup"};
  var KEY = "slw-nlpop", DAY = 864e5;
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function ev(n) { try { if (window.gtag) gtag("event", n, { page: location.pathname }); } catch (e) {} }
  if (/^\/pickem\//.test(location.pathname)) return;
  var s = get();
  if (s.sub || (s.closed && Date.now() - s.closed < 14 * DAY)) return;

  var shown = false, el;
  function build() {
    var st = document.createElement("style");
    st.textContent = ".nlpop{position:fixed;right:16px;bottom:16px;z-index:50;width:min(380px,calc(100vw - 32px));background:var(--navy,#0f1f3d);color:#fff;border-left:8px solid var(--red,#c8102e);box-shadow:0 10px 30px rgba(0,0,0,.28);padding:16px 44px 16px 18px;display:grid;gap:6px;transform:translateY(calc(100% + 24px));transition:transform .35s ease}"
      + ".nlpop.on{transform:none}.nlpop .e{font:500 11px var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase;color:#FF8A99}"
      + ".nlpop b{font:700 20px/1.1 var(--display,sans-serif);text-transform:uppercase}.nlpop p{margin:0;font-size:14px;color:var(--on-navy-muted,#c9d2e3)}"
      + ".nlpop a.go{justify-self:start;margin-top:6px;background:var(--red,#c8102e);color:#fff;font-weight:700;text-decoration:none;padding:9px 14px}"
      + ".nlpop button{position:absolute;top:6px;right:6px;width:34px;height:34px;border:0;background:none;color:#fff;font-size:22px;line-height:1;cursor:pointer}"
      + "@media (max-width:560px){.nlpop{right:12px;left:12px;bottom:12px;width:auto;padding:12px 42px 12px 14px;gap:4px}.nlpop b{font-size:17px}.nlpop p{font-size:13px}}"
      + "@media (prefers-reduced-motion:reduce){.nlpop{transition:none}}";
    document.head.appendChild(st);
    el = document.createElement("aside");
    el.className = "nlpop"; el.setAttribute("aria-label", "Newsletter");
    el.innerHTML = '<span class="e"></span><b></b><p></p><a class="go" target="_blank" rel="noopener"></a><button type="button" aria-label="Close">×</button>';
    el.querySelector(".e").textContent = CFG.eyebrow;
    el.querySelector("b").textContent = CFG.title;
    el.querySelector("p").textContent = CFG.text;
    var a = el.querySelector("a.go"); a.textContent = CFG.button; a.href = CFG.url;
    a.addEventListener("click", function () { set({ sub: Date.now() }); ev("nl_pop_click"); hide(); });
    el.querySelector("button").addEventListener("click", function () { set({ closed: Date.now() }); ev("nl_pop_close"); hide(); });
    document.body.appendChild(el);
  }
  function show(why) {
    if (shown) return; shown = true; build();
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("on"); }); });
    ev("nl_pop_show"); try { if (window.gtag) gtag("event", "nl_pop_trigger", { trigger: why }); } catch (e) {}
  }
  function hide() { if (el) { el.classList.remove("on"); setTimeout(function () { el.remove(); }, 400); } }

  setTimeout(function () { show("time"); }, 20000);
  addEventListener("scroll", function onS() {
    var d = document.documentElement, max = d.scrollHeight - innerHeight;
    if (max > 200 && scrollY / max > 0.5) { removeEventListener("scroll", onS); show("scroll"); }
  }, { passive: true });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
    if (/beehiiv\.com/.test(a.href)) { set({ sub: Date.now() }); return; }  // subscribed through the bar or box
    if (a.host && a.host !== location.host) setTimeout(function () { show("outbound"); }, 1200);  // results / watch links
  }, true);
})();
