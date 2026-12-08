// The Louisiana Business Modernization Index — deterministic scoring.
//
// Pure functions, no network, no AI model. The same module runs in the browser (to show
// results immediately) and on the server (which recomputes scores before saving, so a
// saved score never depends on what the browser sent).

import { QUESTIONS, DIMENSIONS, QUESTION_SET_VERSION } from "./questions.js";

export const SCORING_VERSION = "1.0.0";
export { QUESTION_SET_VERSION, DIMENSIONS };

/** An overall index needs at least this many dimensions with data. */
export const MIN_DIMENSIONS_FOR_INDEX = 2;

export const CATEGORIES = [
  { min: 85, id: "advanced", label: "Advanced modernization foundation" },
  { min: 65, id: "established", label: "Established modernization foundation" },
  { min: 35, id: "developing", label: "Developing modernization capabilities" },
  { min: 0, id: "significant", label: "Significant modernization opportunities" },
];

const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
const optionIds = (q) => new Set(q.options.map((o) => o.id));

/** Is this question shown, given the answers so far? */
export function isVisible(question, answers) {
  const rule = question.showIf;
  if (!rule) return true;
  const value = answers?.[rule.question];
  if (value === undefined || value === null) return true; // not answered yet: keep it in the flow
  if (rule.notIn) return !rule.notIn.includes(value);
  if (rule.in) return rule.in.includes(value);
  return true;
}

export function visibleQuestions(answers) {
  return QUESTIONS.filter((q) => isVisible(q, answers));
}

/** Keep only well-formed answers to known, visible questions. Never throws. */
export function sanitizeAnswers(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  for (const q of QUESTIONS) {
    const raw = input[q.id];
    const valid = optionIds(q);
    if (q.type === "single") {
      if (typeof raw === "string" && valid.has(raw)) out[q.id] = raw;
    } else if (Array.isArray(raw)) {
      const picked = [...new Set(raw.filter((v) => typeof v === "string" && valid.has(v)))];
      if (picked.length) out[q.id] = q.max ? picked.slice(0, q.max) : picked;
    }
    if (q.freeText && typeof input[q.freeText.id] === "string") {
      const text = input[q.freeText.id].replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, q.freeText.maxLength);
      if (text) out[q.freeText.id] = text;
    }
  }
  // Drop answers to questions that the other answers have hidden.
  for (const q of QUESTIONS) if (!isVisible(q, out)) delete out[q.id];
  return out;
}

export function categoryFor(score) {
  if (score === null || score === undefined) return null;
  return CATEGORIES.find((c) => score >= c.min);
}

const round = (n) => Math.round(n);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Scores for each dimension: { score: 0–100 | null, answered, reason }. */
export function scoreDimensions(answers) {
  const result = {};
  for (const dim of DIMENSIONS) {
    const questions = QUESTIONS.filter((q) => q.dimension === dim.id);
    const shown = questions.filter((q) => isVisible(q, answers));
    const values = [];
    for (const q of shown) {
      const option = q.options.find((o) => o.id === answers[q.id]);
      if (option && typeof option.score === "number") values.push(option.score);
    }
    let reason = null;
    if (!values.length) reason = shown.length ? "insufficient_data" : "not_applicable";
    result[dim.id] = { id: dim.id, label: dim.label, score: values.length ? round(mean(values)) : null, answered: values.length, reason };
  }
  return result;
}

// Public opportunity areas. These describe business outcomes; they do not name products.
export const OPPORTUNITIES = {
  commercial_pipeline: {
    title: "A more consistent flow of new commercial business",
    summary: "New business depends heavily on referrals or arrives unevenly.",
    recommendation: "Identify the commercial buyers who fit your work, reach them with targeted outreach, and track every opportunity in one visible pipeline.",
  },
  quoting_followup: {
    title: "Faster quotations and reliable sales follow-up",
    summary: "Inquiries, proposals and quotations are handled by hand, so some go unanswered or arrive late.",
    recommendation: "Capture every request for quotation in one place, pull the details from incoming documents automatically, and follow up on a schedule instead of from memory.",
  },
  field_documentation: {
    title: "Field paperwork that is complete the first time",
    summary: "Field tickets and reports arrive late, incomplete or on paper, which slows invoicing and reporting.",
    recommendation: "Let field employees report by phone or text in their own words, with required details checked as they go and a structured document produced for approval.",
  },
  knowledge_capture: {
    title: "Company knowledge that does not walk out the door",
    summary: "Important know-how lives with a few experienced people or is scattered across folders.",
    recommendation: "Capture what your most experienced people know and make procedures and technical information searchable for everyone who needs them.",
  },
  admin_automation: {
    title: "Less repetitive paperwork and data entry",
    summary: "Your team spends significant time on repetitive administrative work.",
    recommendation: "Sort incoming email and documents automatically, extract the details that are re-typed today, and route each item to the right person with a draft ready to review.",
  },
  order_processing: {
    title: "Purchase orders processed without re-keying",
    summary: "Orders and related documents are entered by hand into your systems.",
    recommendation: "Extract and validate purchase order details automatically and pass them into the business systems you already use.",
  },
  systems_integration: {
    title: "Business systems that share information",
    summary: "Your software does not communicate well, so people move data between systems by hand.",
    recommendation: "Connect the systems you already own so information is entered once and is available wherever it is needed.",
  },
  customer_service: {
    title: "Quicker, more consistent customer service",
    summary: "Improving how customers are served is a stated priority.",
    recommendation: "Give customers timely answers and status updates, and give your team the customer history they need at the moment they need it.",
  },
};

const ORDER = Object.keys(OPPORTUNITIES);

/** Weighted evidence for each opportunity area. Returns [{ id, weight, evidence[] }]. */
export function opportunityEvidence(answers) {
  const w = Object.fromEntries(ORDER.map((id) => [id, { id, weight: 0, evidence: [] }]));
  const add = (id, weight, questionId) => { w[id].weight += weight; w[id].evidence.push(questionId); };
  const a = answers;
  const has = (q, v) => Array.isArray(a[q]) ? a[q].includes(v) : a[q] === v;

  if (has("customer_acquisition", "inconsistent")) add("commercial_pipeline", 3, "customer_acquisition");
  if (has("customer_acquisition", "referrals")) add("commercial_pipeline", 2, "customer_acquisition");
  if (has("objectives", "acquire_customers")) add("commercial_pipeline", 1, "objectives");
  if (has("objectives", "new_markets")) add("commercial_pipeline", 1, "objectives");
  if (has("priority_problem", "more_business")) add("commercial_pipeline", 3, "priority_problem");

  if (has("sales_operations", "manual")) add("quoting_followup", 3, "sales_operations");
  if (has("sales_operations", "spreadsheets")) add("quoting_followup", 2, "sales_operations");
  if (has("sales_operations", "software_manual")) add("quoting_followup", 1, "sales_operations");
  if (has("priority_problem", "sales_followup")) add("quoting_followup", 3, "priority_problem");

  const hasField = a.field_employees && a.field_employees !== "none";
  if (hasField) {
    if (has("field_documentation", "paper")) add("field_documentation", 3, "field_documentation");
    if (has("field_documentation", "calls_texts")) add("field_documentation", 2, "field_documentation");
    if (has("reporting_delays", "frequently")) add("field_documentation", 2, "reporting_delays");
    if (has("reporting_delays", "sometimes")) add("field_documentation", 1, "reporting_delays");
    if (has("paperwork_time", "over_60")) add("field_documentation", 2, "paperwork_time");
    if (has("paperwork_time", "30_60")) add("field_documentation", 1, "paperwork_time");
    if (has("priority_problem", "field_docs")) add("field_documentation", 3, "priority_problem");
  }

  if (has("knowledge", "people")) add("knowledge_capture", 3, "knowledge");
  if (has("knowledge", "scattered")) add("knowledge_capture", 2, "knowledge");
  if (has("priority_problem", "knowledge")) add("knowledge_capture", 3, "priority_problem");

  if (has("admin_workload", "daily")) add("admin_automation", 3, "admin_workload");
  if (has("admin_workload", "weekly")) add("admin_automation", 2, "admin_workload");
  if (has("priority_problem", "paperwork")) add("admin_automation", 3, "priority_problem");
  if (has("priority_problem", "reduce_costs")) add("admin_automation", 2, "priority_problem");

  if (has("industry", "equipment") && (has("admin_workload", "daily") || has("admin_workload", "weekly"))) add("order_processing", 3, "industry");

  if (has("systems_integration", "disconnected")) add("systems_integration", 3, "systems_integration");
  if (has("systems_integration", "manual_transfers")) add("systems_integration", 2, "systems_integration");
  if (has("barriers", "software_limits")) add("systems_integration", 1, "barriers");
  if (has("priority_problem", "connect_systems")) add("systems_integration", 3, "priority_problem");

  if (has("priority_problem", "customer_service")) add("customer_service", 3, "priority_problem");
  if (has("objectives", "customer_experience")) add("customer_service", 1, "objectives");

  return ORDER.map((id) => ({ ...w[id], evidence: [...new Set(w[id].evidence)] }));
}

export function topOpportunities(answers, limit = 3) {
  return opportunityEvidence(answers)
    .filter((o) => o.weight > 0)
    .sort((x, y) => y.weight - x.weight || ORDER.indexOf(x.id) - ORDER.indexOf(y.id))
    .slice(0, limit)
    .map((o) => ({ ...o, ...OPPORTUNITIES[o.id] }));
}

const joinList = (items) => items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/** Full public result for a set of answers. */
export function scoreAssessment(rawAnswers) {
  const answers = sanitizeAnswers(rawAnswers);
  const dimensions = scoreDimensions(answers);
  const scored = Object.values(dimensions).filter((d) => d.score !== null);
  const overall = scored.length >= MIN_DIMENSIONS_FOR_INDEX ? round(mean(scored.map((d) => d.score))) : null;
  const category = categoryFor(overall);
  const opportunities = topOpportunities(answers);

  let interpretation;
  if (overall === null) {
    interpretation = "There is not enough information in your responses to calculate an overall index. Several answers were marked not applicable or unsure. A consultation is the quickest way to fill in the picture.";
  } else if (opportunities.length) {
    interpretation = `Based on your responses, your organization may benefit most from ${joinList(opportunities.map((o) => lowerFirst(o.title)))}.`;
  } else {
    interpretation = "Your responses describe business processes that are already working well. A consultation can confirm where further gains are realistic.";
  }

  return {
    questionSetVersion: QUESTION_SET_VERSION,
    scoringVersion: SCORING_VERSION,
    answers,
    overall,
    category: category ? { id: category.id, label: category.label } : null,
    dimensions,
    dimensionsScored: scored.length,
    opportunities,
    interpretation,
  };
}

/** Human-readable label for an answer, for reports. */
export function answerLabels(questionId, answers) {
  const q = byId[questionId];
  if (!q) return [];
  const value = answers[questionId];
  const ids = Array.isArray(value) ? value : value ? [value] : [];
  return ids.map((id) => q.options.find((o) => o.id === id)?.label).filter(Boolean);
}

export function isComplete(answers) {
  return visibleQuestions(answers).every((q) => {
    const v = answers[q.id];
    return q.type === "multi" ? Array.isArray(v) && v.length > 0 : typeof v === "string";
  });
}
