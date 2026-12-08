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
      const body = JSON.stringify({ event, path: location.pathname, utm, detail });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
      else fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    } catch {}
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-track]");
    if (el) window.aimTrack(el.dataset.track + "_clicked");
  });
})();
