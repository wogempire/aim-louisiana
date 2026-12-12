import { test } from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS, DIMENSIONS, SECTORS } from "../assets/assessment/questions.js";
import { scoreAssessment, scoreDimensions, sanitizeAnswers, visibleQuestions, categoryFor, topOpportunities, isComplete, localized, answerLabels, CATEGORIES } from "../assets/assessment/scoring.js";

const best = { industry: "industrial", company_size: "26_50", objectives: ["profitability"], customer_acquisition: "predictable", sales_operations: "integrated", admin_workload: "little", workflow_coordination: "automated", field_employees: "11_25", field_documentation: "integrated", reporting_delays: "never", paperwork_time: "under_10", knowledge: "searchable", systems_integration: "integrated", ai_adoption: "none", barriers: ["cost"], priority_problem: "other", timeline: "exploring" };
const worst = { ...best, customer_acquisition: "inconsistent", sales_operations: "manual", admin_workload: "daily", workflow_coordination: "memory", field_documentation: "paper", reporting_delays: "frequently", paperwork_time: "over_60", knowledge: "people", systems_integration: "disconnected", priority_problem: "paperwork" };

test("question bank is well formed", () => {
  const ids = new Set();
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), `duplicate id ${q.id}`); ids.add(q.id);
    assert.ok(["single", "multi"].includes(q.type));
    assert.ok(q.options.length >= 2);
    assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length, `${q.id} has duplicate option ids`);
    if (q.dimension) {
      assert.ok(DIMENSIONS.some((d) => d.id === q.dimension), `${q.id} has unknown dimension`);
      for (const o of q.options) assert.ok(o.score === null || (o.score >= 0 && o.score <= 100), `${q.id}/${o.id} score out of range`);
    } else {
      for (const o of q.options) assert.equal(o.score, undefined, `${q.id} is context only and must not carry scores`);
    }
    if (q.showIf) assert.ok(QUESTIONS.findIndex((x) => x.id === q.showIf.question) < QUESTIONS.indexOf(q), `${q.id} depends on a later question`);
  }
  assert.equal(QUESTIONS.length, 17);
  for (const d of DIMENSIONS) assert.ok(QUESTIONS.some((q) => q.dimension === d.id), `${d.id} has no questions`);
});

test("best and worst answers give the expected indexes", () => {
  const top = scoreAssessment(best);
  assert.equal(top.overall, 100);
  assert.equal(top.category.id, "advanced");
  const low = scoreAssessment(worst);
  // growth 10, administrative 10, operations 10, knowledge 15, technology 10 => 11
  assert.deepEqual(Object.fromEntries(Object.values(low.dimensions).map((d) => [d.id, d.score])), { growth: 10, administrative: 10, operations: 10, knowledge: 15, technology: 10 });
  assert.equal(low.overall, 11);
  assert.equal(low.category.id, "significant");
});

test("dimension score is the mean of its answered questions", () => {
  const d = scoreDimensions(sanitizeAnswers({ ...best, customer_acquisition: "referrals", sales_operations: "software_manual" }));
  assert.equal(d.growth.score, Math.round((35 + 70) / 2));
  assert.equal(d.growth.answered, 2);
});

test("AI adoption never changes the index", () => {
  const scores = ["none", "experimenting", "selected", "integrated", "unsure"].map((v) => scoreAssessment({ ...worst, ai_adoption: v }).overall);
  assert.equal(new Set(scores).size, 1);
});

test("context questions never change the index", () => {
  const base = scoreAssessment(worst).overall;
  assert.equal(scoreAssessment({ ...worst, industry: "other", company_size: "250_plus", objectives: ["new_markets", "reduce_costs"], barriers: ["security", "time"], timeline: "immediately" }).overall, base);
});

test("not-applicable and unsure answers are excluded, not counted as zero", () => {
  const r = scoreAssessment({ ...best, customer_acquisition: "na", sales_operations: "na", systems_integration: "unsure" });
  assert.equal(r.dimensions.growth.score, null);
  assert.equal(r.dimensions.growth.reason, "insufficient_data");
  assert.equal(r.dimensions.technology.score, null);
  assert.equal(r.overall, 100, "remaining dimensions are all 100");
  const partial = scoreAssessment({ ...worst, paperwork_time: "unsure" });
  assert.equal(partial.dimensions.operations.score, 10);
  assert.equal(partial.dimensions.operations.answered, 3);
});

test("no field employees hides field questions; operations is then scored on coordination alone", () => {
  const answers = { ...worst, field_employees: "none" };
  const shown = visibleQuestions(answers).map((q) => q.id);
  for (const id of ["field_documentation", "reporting_delays", "paperwork_time"]) assert.ok(!shown.includes(id));
  const r = scoreAssessment(answers);
  assert.equal(r.dimensions.operations.score, 10);
  assert.equal(r.dimensions.operations.answered, 1);
  assert.equal(r.answers.field_documentation, undefined, "stale hidden answers are dropped");
  assert.equal(r.overall, Math.round((10 + 10 + 10 + 15 + 10) / 5));
  assert.ok(!r.opportunities.some((o) => o.id === "field_documentation"));
  assert.ok(isComplete(sanitizeAnswers(answers)));
});

test("too little data gives no overall index", () => {
  const r = scoreAssessment({ industry: "other", company_size: "1_10", customer_acquisition: "na", sales_operations: "na", admin_workload: "daily", workflow_coordination: "unsure", field_employees: "none", systems_integration: "unsure" });
  assert.equal(r.dimensionsScored, 1);
  assert.equal(r.overall, null);
  assert.equal(r.category, null);
  assert.match(r.interpretation, /not enough information/);
});

test("category boundaries match the published bands", () => {
  const expected = { 0: "significant", 34: "significant", 35: "developing", 64: "developing", 65: "established", 84: "established", 85: "advanced", 100: "advanced" };
  for (const [score, id] of Object.entries(expected)) assert.equal(categoryFor(Number(score)).id, id);
  assert.equal(categoryFor(null), null);
  assert.equal(CATEGORIES.length, 4);
});

test("malformed input is discarded safely", () => {
  assert.deepEqual(sanitizeAnswers(null), {});
  assert.deepEqual(sanitizeAnswers("x"), {});
  const s = sanitizeAnswers({ industry: "<script>", company_size: 5, objectives: ["acquire_customers", "bogus", "profitability", "productivity", "new_markets"], barriers: "cost", unknown: "x", priority_problem: "other", priority_detail: "  " + "a".repeat(900) });
  assert.equal(s.industry, undefined);
  assert.equal(s.company_size, undefined);
  assert.equal(s.objectives.length, 3, "multi-select is capped at its maximum");
  assert.equal(s.barriers, undefined);
  assert.equal(s.unknown, undefined);
  assert.equal(s.priority_detail.length, 600);
  assert.equal(scoreAssessment({}).overall, null);
});

test("opportunities are ranked by evidence and capped at three", () => {
  const r = scoreAssessment(worst);
  assert.equal(r.opportunities.length, 3);
  // field: paper 3 + frequent delays 2 + over an hour 2 = 7; admin: daily 3 + stated priority 3 = 6
  assert.deepEqual(r.opportunities.map((o) => o.id).slice(0, 2), ["field_documentation", "admin_automation"]);
  assert.equal(scoreAssessment({ ...worst, field_employees: "none" }).opportunities[0].id, "admin_automation");
  assert.ok(scoreAssessment({ ...worst, field_employees: "none", priority_problem: "other", admin_workload: "little" }).opportunities.some((o) => o.id === "workflow_coordination"));
  for (const o of r.opportunities) { assert.ok(o.title && o.recommendation && o.evidence.length); }
  assert.equal(topOpportunities(sanitizeAnswers(best)).length, 0);
  assert.match(scoreAssessment(best).interpretation, /already working well/);
});

test("scoring is deterministic and versioned", () => {
  assert.deepEqual(scoreAssessment(worst), scoreAssessment(structuredClone(worst)));
  const r = scoreAssessment(worst);
  assert.match(r.scoringVersion, /^\d+\.\d+\.\d+$/);
  assert.match(r.questionSetVersion, /^\d+\.\d+\.\d+$/);
});

test("public opportunity text names no internal products", () => {
  const text = JSON.stringify(scoreAssessment(worst)) + JSON.stringify(scoreAssessment({ ...worst, industry: "faith", priority_problem: "communications" }));
  for (const name of ["QuoteFlow", "FieldIntake", "Company Mind", "Inbox Intelligence", "SmartOrder", "Industrial Demand Engine", "Managed Media"]) assert.ok(!text.includes(name), name);
});

test("sector wording changes labels only, never ids or scores", () => {
  assert.deepEqual(QUESTIONS[0].options.map((o) => o.id), SECTORS.map((s) => s.id), "the first question identifies the organization type");
  for (const q of QUESTIONS) {
    for (const [sector, v] of Object.entries(q.bySector || {})) {
      assert.ok(SECTORS.some((s) => s.id === sector), `${q.id}: unknown sector ${sector}`);
      for (const id of Object.keys(v.labels || {})) assert.ok(q.options.some((o) => o.id === id), `${q.id}/${sector}: label for unknown option ${id}`);
      const loc = localized(q, sector);
      assert.deepEqual(loc.options.map((o) => [o.id, o.score]), q.options.map((o) => [o.id, o.score]));
    }
  }
  const faith = localized(QUESTIONS.find((q) => q.id === "customer_acquisition"), "faith");
  assert.match(faith.title, /reach and connect with new people/);
  assert.equal(answerLabels("priority_problem", { industry: "faith", priority_problem: "communications" })[0], "Keep up with newsletters, media and communications");
});

test("the same answers score the same in every sector", () => {
  const scores = SECTORS.map((s) => scoreAssessment({ ...worst, industry: s.id }).overall);
  assert.equal(new Set(scores).size, 1);
  assert.equal(scoreAssessment({ ...worst, industry: "faith" }).sector, "faith");
  assert.equal(scoreAssessment({ ...worst, industry: "nonsense" }).sector, "other");
});

test("opportunities are worded for the sector", () => {
  const faith = scoreAssessment({ ...worst, industry: "faith", field_employees: "none", priority_problem: "communications", objectives: ["acquire_customers"] });
  assert.equal(faith.opportunities[0].id, "communications");
  const text = faith.opportunities.map((o) => o.title + o.summary + o.recommendation).join(" ") + faith.interpretation;
  assert.ok(!/commercial|quotation|RFQ/i.test(text), "no industrial vocabulary in a faith result");
  const industrial = scoreAssessment({ ...worst, field_employees: "none", priority_problem: "sales_followup" });
  assert.match(industrial.opportunities.map((o) => o.title).join(" "), /quotation/);
});
