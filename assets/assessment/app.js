// Assessment flow: one question at a time, answers kept in sessionStorage for this tab.
import { visibleQuestions, sanitizeAnswers, isComplete, localized, sectorOf, isSector } from "./scoring.js";

const KEY = "aim.assessment";
const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, children = []) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") node.textContent = v; else if (k === "class") node.className = v; else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
};

function load() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (s && typeof s === "object") return { answers: sanitizeAnswers(s.answers), position: Number.isInteger(s.position) ? s.position : 0, startedAt: s.startedAt || Date.now(), completedAt: s.completedAt || null };
  } catch {}
  return { answers: {}, position: 0, startedAt: null, completedAt: null };
}
let state = load();

// A sector chosen on the homepage (or passed as ?sector=) pre-selects the first answer.
try {
  const fromUrl = new URLSearchParams(location.search).get("sector");
  if (isSector(fromUrl)) sessionStorage.setItem("aim.sector", fromUrl);
  const remembered = sessionStorage.getItem("aim.sector");
  if (isSector(remembered) && !state.answers.industry) state.answers.industry = remembered;
} catch {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

const intro = $("intro"), flow = $("flow"), form = $("question-form"), box = $("question");
const back = $("back"), next = $("next"), bar = $("progress-bar"), label = $("progress-label");

function currentQuestions() { return visibleQuestions(state.answers); }

function answered(q) {
  const v = state.answers[q.id];
  return q.type === "multi" ? Array.isArray(v) && v.length > 0 : typeof v === "string";
}

function render(focus = true) {
  const questions = currentQuestions();
  state.position = Math.max(0, Math.min(state.position, questions.length - 1));
  const q = localized(questions[state.position], sectorOf(state.answers));
  const total = questions.length;
  label.textContent = `Question ${state.position + 1} of ${total}`;
  const pct = Math.round((state.position / total) * 100);
  bar.style.width = pct + "%";
  bar.parentElement.setAttribute("aria-valuenow", String(pct));

  const multi = q.type === "multi";
  const legend = el("legend", { class: "q-title", tabindex: "-1", text: q.title });
  const options = el("div", { class: "options" }, q.options.map((o) => {
    const checked = multi ? (state.answers[q.id] || []).includes(o.id) : state.answers[q.id] === o.id;
    const input = el("input", { type: multi ? "checkbox" : "radio", name: q.id, value: o.id, checked });
    return el("label", { class: "option" }, [input, el("span", { text: o.label })]);
  }));
  const fieldset = el("fieldset", { class: "stack q-enter", style: "border:0;padding:0;margin:0;gap:24px;min-width:0" }, [
    legend,
    q.help ? el("p", { class: "lede", id: "q-help", text: q.help }) : null,
    options,
  ]);
  if (q.help) fieldset.setAttribute("aria-describedby", "q-help");
  const limit = el("p", { class: "small", role: "status", id: "q-limit" });
  fieldset.append(limit);
  if (q.freeText) {
    const ta = el("textarea", { class: "input", id: q.freeText.id, maxlength: q.freeText.maxLength, rows: "3" });
    ta.value = state.answers[q.freeText.id] || "";
    ta.addEventListener("input", () => { const v = ta.value.trim(); if (v) state.answers[q.freeText.id] = v; else delete state.answers[q.freeText.id]; save(); });
    fieldset.append(el("div", { class: "field" }, [el("label", { for: q.freeText.id, text: q.freeText.label })].concat([ta], q.freeText.hint ? [el("span", { class: "hint", text: q.freeText.hint })] : [])));
  }
  box.replaceChildren(fieldset);

  options.addEventListener("change", (e) => {
    const picked = [...options.querySelectorAll("input:checked")].map((i) => i.value);
    if (multi) {
      if (q.max && picked.length > q.max) { e.target.checked = false; limit.textContent = `You can choose up to ${q.max}. Deselect one to change your choice.`; return; }
      limit.textContent = "";
      if (picked.length) state.answers[q.id] = picked; else delete state.answers[q.id];
    } else {
      state.answers[q.id] = picked[0];
    }
    state.completedAt = null;
    if (q.id === "industry") { try { sessionStorage.setItem("aim.sector", state.answers.industry); } catch {} }
    save();
    next.disabled = !answered(q);
  });

  back.disabled = state.position === 0;
  next.textContent = state.position === total - 1 ? "See my results" : "Continue";
  next.disabled = !answered(q);
  if (focus) legend.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
}

function show() {
  intro.hidden = true;
  flow.hidden = false; flow.style.display = "flex";
  render();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const questions = currentQuestions();
  const q = questions[state.position];
  if (!answered(q)) return;
  state.answers = sanitizeAnswers(state.answers); // drops answers hidden by a changed earlier answer
  const after = currentQuestions();
  const idx = after.findIndex((x) => x.id === q.id);
  if (idx < after.length - 1) { state.position = idx + 1; save(); render(); return; }
  if (!isComplete(state.answers)) { state.position = after.findIndex((x) => !answered(x)); save(); render(); return; }
  state.completedAt = Date.now(); save();
  window.aimTrack?.("assessment_completed");
  location.href = "/results/";
});
back.addEventListener("click", () => { if (state.position > 0) { state.position -= 1; save(); render(); } });

$("start").addEventListener("click", () => {
  if (!state.startedAt) { state.startedAt = Date.now(); window.aimTrack?.("assessment_started"); }
  if (state.completedAt) state.position = 0;
  save(); show();
});
$("restart").addEventListener("click", () => {
  state = { answers: {}, position: 0, startedAt: Date.now(), completedAt: null }; save();
  window.aimTrack?.("assessment_started"); show();
});
if (state.startedAt && Object.keys(state.answers).length) {
  $("start").textContent = state.completedAt ? "Review my answers" : "Continue where I left off";
  $("restart").hidden = false;
}
