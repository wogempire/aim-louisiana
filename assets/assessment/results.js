// Results page: scores are calculated in the browser from this session's answers.
// Nothing is sent to AIM unless the visitor submits the report form.
import { scoreAssessment, isComplete, sanitizeAnswers } from "./scoring.js";

const KEY = "aim.assessment";
const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, children = []) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === "text") node.textContent = v; else if (k === "class") node.className = v; else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v); }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
};

let state = null;
try { state = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch {}
const answers = sanitizeAnswers(state?.answers);

if (!state || !isComplete(answers)) {
  $("empty").hidden = false;
} else {
  const r = scoreAssessment(answers);
  $("results").hidden = false;

  const headlines = {
    significant: "Your organization has significant opportunities to modernize.",
    developing: "Your organization has opportunities to modernize.",
    established: "Your organization has an established foundation to build on.",
    advanced: "Your organization has an advanced modernization foundation.",
  };
  if (r.overall === null) {
    $("headline").textContent = "We need a little more information to calculate your index.";
    $("score-num").textContent = "—";
    $("score-num").setAttribute("aria-label", "No overall index");
    $("score-of").hidden = true;
    $("category").textContent = "Insufficient data for an overall index";
  } else {
    $("headline").textContent = headlines[r.category.id];
    $("score-num").textContent = String(r.overall);
    $("category").textContent = r.category.label;
  }
  $("interpretation").textContent = r.interpretation;
  $("versions").textContent = `Question set ${r.questionSetVersion}, scoring method ${r.scoringVersion}.`;

  $("dims").replaceChildren(...Object.values(r.dimensions).map((d) => {
    if (d.score === null) {
      const why = d.reason === "not_applicable" ? "Not applicable to your organization" : "Not enough information to score";
      return el("li", {}, [el("span", { class: "name", text: d.label }), el("span", { class: "na", text: why })]);
    }
    const fill = el("i"); fill.style.width = d.score + "%";
    return el("li", {}, [
      el("span", { class: "name", text: d.label }),
      el("span", { class: "bar", role: "img", "aria-label": `${d.score} out of 100` }, fill),
      el("span", { class: "val", "aria-hidden": "true", text: String(d.score) }),
    ]);
  }));

  if (r.opportunities.length) {
    $("opps").replaceChildren(...r.opportunities.map((o) => el("li", {}, [
      el("h3", { class: "h3", text: o.title }),
      el("p", { text: o.summary }),
      el("p", { text: o.recommendation }),
    ])));
  } else {
    $("opps-section").hidden = true;
  }

  // Parish suggestions (free text is still accepted for businesses based elsewhere).
  const parishes = "Acadia,Allen,Ascension,Assumption,Avoyelles,Beauregard,Bienville,Bossier,Caddo,Calcasieu,Caldwell,Cameron,Catahoula,Claiborne,Concordia,De Soto,East Baton Rouge,East Carroll,East Feliciana,Evangeline,Franklin,Grant,Iberia,Iberville,Jackson,Jefferson,Jefferson Davis,Lafayette,Lafourche,LaSalle,Lincoln,Livingston,Madison,Morehouse,Natchitoches,Orleans,Ouachita,Plaquemines,Pointe Coupee,Rapides,Red River,Richland,Sabine,St. Bernard,St. Charles,St. Helena,St. James,St. John the Baptist,St. Landry,St. Martin,St. Mary,St. Tammany,Tangipahoa,Tensas,Terrebonne,Union,Vermilion,Vernon,Washington,Webster,West Baton Rouge,West Carroll,West Feliciana,Winn";
  $("parishes").replaceChildren(...parishes.split(",").map((p) => el("option", { value: `${p} Parish` })));

  const panel = $("lead-panel"), openBtn = $("open-form"), form = $("lead-form"), outcome = $("outcome"), errorBox = $("form-error"), submit = $("submit");
  const shownAt = Date.now();
  openBtn.addEventListener("click", () => {
    panel.hidden = false; openBtn.setAttribute("aria-expanded", "true");
    $("f-name").focus(); window.aimTrack?.("report_form_opened");
  });

  const required = { fullName: "Enter your full name.", company: "Enter your organization name.", email: "Enter a valid business email address.", position: "Enter your position.", location: "Enter your parish or business location." };
  function validate(data) {
    const errors = {};
    for (const [k, msg] of Object.entries(required)) if (!String(data[k] || "").trim()) errors[k] = msg;
    if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim())) errors.email = required.email;
    return errors;
  }
  function showErrors(errors) {
    form.querySelectorAll(".field").forEach((f) => { f.classList.remove("invalid"); f.querySelector(".error")?.remove(); f.querySelector(".input")?.removeAttribute("aria-invalid"); });
    for (const [name, msg] of Object.entries(errors)) {
      const input = form.elements[name]; if (!input) continue;
      const field = input.closest(".field"); field.classList.add("invalid");
      const id = `e-${name}`; field.append(el("span", { class: "error", id, text: msg }));
      input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", id);
    }
    const first = Object.keys(errors)[0];
    if (first) form.elements[first]?.focus();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.textContent = "";
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    const errors = validate(data);
    showErrors(errors);
    if (Object.keys(errors).length) return;
    let utm = {}; try { utm = JSON.parse(sessionStorage.getItem("aim.utm") || "{}"); } catch {}
    const payload = {
      answers,
      contact: { fullName: data.fullName, company: data.company, email: data.email, position: data.position, location: data.location, website: data.website || "", phone: data.phone || "", consultationMethod: data.consultationMethod || "" },
      marketingConsent: form.elements.marketingConsent.checked,
      fax: data.fax || "",
      elapsedMs: Date.now() - shownAt,
      utm,
    };
    submit.disabled = true; submit.textContent = "Preparing your roadmap…";
    window.aimTrack?.("report_requested");
    let res, body = null;
    try {
      res = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      body = await res.json().catch(() => null);
    } catch {}
    submit.disabled = false; submit.textContent = "Send my roadmap";
    if (!res || !body) { errorBox.textContent = "We could not reach the roadmap service. Nothing was saved or sent. Please try again in a moment."; return; }
    if (!res.ok) {
      if (body.fields) showErrors(body.fields);
      errorBox.textContent = body.message || "We could not process this request. Nothing was saved or sent.";
      return;
    }
    renderOutcome(body, data.email);
  });

  function renderOutcome(body, email) {
    form.hidden = true; outcome.hidden = false;
    const parts = [];
    const emailed = body.email?.accepted === true, saved = body.saved === true;
    if (emailed) window.aimTrack?.("report_delivery_accepted");
    parts.push(el("h3", { class: "h3", text: emailed ? "Your roadmap is on its way." : "Your roadmap is ready." }));
    if (emailed) parts.push(el("p", { class: "status", text: `Our email provider accepted your roadmap for delivery to ${email}. If it does not arrive within a few minutes, check your spam folder.` }));
    else parts.push(el("p", { class: "status warn", text: body.email?.configured === false
      ? "Email delivery is not set up on this site yet, so your roadmap was not emailed. You can download it below."
      : "Your roadmap could not be emailed just now. You can download it below." }));
    if (!saved) parts.push(el("p", { class: "status warn", text: body.database?.configured === false
      ? "Record keeping is not set up on this site yet, so your request was not saved and nobody at AIM Louisiana has been notified. To speak with a consultant, please use the consultation page."
      : "We could not save your request, so nobody at AIM Louisiana has been notified. To speak with a consultant, please use the consultation page." }));
    const actions = el("div", { class: "actions" });
    if (body.pdfBase64) {
      const bytes = Uint8Array.from(atob(body.pdfBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      actions.append(el("a", { class: "btn navy", href: url, download: body.filename || "AIM-Louisiana-Modernization-Roadmap.pdf", text: "Download my roadmap (PDF)" }));
    } else {
      parts.push(el("p", { class: "status bad", text: "The PDF roadmap could not be generated. Please try again later or reserve a consultation instead." }));
    }
    actions.append(el("a", { class: "btn outline", href: "/consultation/", "data-track": "consultation_cta", text: "Schedule a consultation" }));
    parts.push(actions);
    outcome.replaceChildren(...parts);
    outcome.focus();
  }
}
