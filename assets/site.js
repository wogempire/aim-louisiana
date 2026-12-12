// AIM Louisiana — shared behaviour. No dependencies.
(() => {
  // 1. Consultation booking link (configured in /assets/config.js).
  const url = window.AIM_CONFIG?.bookingUrl;
  const link = document.getElementById("booking-link");
  const status = document.getElementById("booking-status");
  if (link && status && url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:") {
        link.href = parsed.href;
        link.hidden = false;
        status.textContent = "Choose an available consultation time using our scheduling page.";
      }
    } catch {}
  }

  // 2. Silent looping video: only when in view, never for reduced-motion visitors.
  //    Each <video data-autoplay> has a poster, which is what everyone else sees.
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection?.saveData === true;
  const videos = document.querySelectorAll("video[data-autoplay]");
  if (videos.length && !reduce && !saveData && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target;
        if (e.isIntersecting) { v.muted = true; v.play().catch(() => {}); } else { v.pause(); }
      }
    }, { rootMargin: "200px 0px" });
    videos.forEach((v) => io.observe(v));
  }

  // 3. Campaign attribution: keep UTM parameters for this browser session only.
  try {
    const params = new URLSearchParams(location.search);
    const utm = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
      const v = params.get(k);
      if (v) utm[k] = v.slice(0, 120);
    }
    if (Object.keys(utm).length) sessionStorage.setItem("aim.utm", JSON.stringify(utm));
  } catch {}

  // 4. First-party conversion events. No personal data, no assessment answers, no ad platforms.
  window.aimTrack = (event, detail = {}) => {
    try {
      let utm = {};
      try { utm = JSON.parse(sessionStorage.getItem("aim.utm") || "{}"); } catch {}
      let sector = null; try { sector = sessionStorage.getItem("aim.sector"); } catch {}
      const body = JSON.stringify({ event, path: location.pathname, utm, detail: { sector, ...detail } });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
      else fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    } catch {}
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-track]");
    if (el) window.aimTrack(el.dataset.track + "_clicked");
  });
})();

// Sector selector on the homepage ("Where AI fits"). The choice is remembered for this
// browser session and carried into the assessment and consultation pages.
(() => {
  const tabs = [...document.querySelectorAll(".sector-tabs [role=tab]")];
  const remember = (id) => { try { sessionStorage.setItem("aim.sector", id); } catch {} };
  const recall = () => { try { return sessionStorage.getItem("aim.sector"); } catch { return null; } };
  if (tabs.length) {
    const select = (id, { focus = false, store = true } = {}) => {
      const tab = tabs.find((t) => t.dataset.sector === id);
      if (!tab) return;
      for (const t of tabs) {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      }
      document.querySelectorAll("[data-sector-media]").forEach((m) => {
        m.hidden = m.dataset.sectorMedia !== id;
        const v = m.querySelector("video"); if (v && m.hidden) v.pause();
      });
      if (store) { remember(id); window.aimTrack?.("sector_selected", { sector: id }); }
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab.dataset.sector));
      tab.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        let next = null;
        if (step) next = tabs[(i + step + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next.dataset.sector, { focus: true }); }
      });
    });
    document.querySelectorAll("[data-sector-link]").forEach((a) => a.addEventListener("click", () => select(a.dataset.sectorLink)));
    const start = recall();
    if (start) select(start, { store: false });
  }
  // Consultation page: show which sector the visitor was exploring.
  const note = document.getElementById("sector-note");
  const names = { industrial: "Industrial & Manufacturing", business: "Business & Professional Services", faith: "Faith & Community Organizations", healthcare: "Healthcare & Wellness", education: "Education & Workforce", hospitality: "Hospitality & Local Commerce" };
  if (note && names[recall()]) { note.textContent = `You were exploring: ${names[recall()]}. Mention it when you book so your consultant can prepare.`; note.hidden = false; }
})();
