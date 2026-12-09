import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreAssessment } from "../assets/assessment/scoring.js";
import { QUESTIONS } from "../assets/assessment/questions.js";
import { buildInsights, fieldPaperworkHours, sectorPatterns, RESEARCH } from "../api/_lib/insights.js";
import { buildReportPdf } from "../api/_lib/pdf.js";

const base = { industry: "industrial", company_size: "51_100", objectives: ["acquire_customers", "reduce_costs"], customer_acquisition: "referrals", sales_operations: "spreadsheets", admin_workload: "daily", workflow_coordination: "paper", field_employees: "26_50", field_documentation: "paper", reporting_delays: "frequently", paperwork_time: "30_60", knowledge: "people", systems_integration: "manual_transfers", ai_adoption: "experimenting", barriers: ["cost", "where_to_begin"], priority_problem: "field_docs", timeline: "30_90_days" };
const contact = { fullName: "Test Person", company: "Bayou Field Services, LLC" };
const insightsFor = (answers) => { const r = scoreAssessment(answers); return { r, i: buildInsights(r, contact) }; };

test("field paperwork hours are plain arithmetic on the selected ranges", () => {
  const h = fieldPaperworkHours(base); // 26-50 people x 30-60 min x 5 days
  assert.equal(h.low, Math.round(26 * 30 * 5 / 60)); assert.equal(h.high, Math.round(50 * 60 * 5 / 60));
  assert.match(h.caveat, /not an estimate of savings/);
  const open = fieldPaperworkHours({ field_employees: "100_plus", paperwork_time: "over_60" });
  assert.equal(open.low, 500); assert.equal(open.high, null); assert.match(open.text, /at least 500 hours/);
  for (const a of [{ field_employees: "none", paperwork_time: "30_60" }, { field_employees: "11_25", paperwork_time: "unsure" }, { field_employees: "11_25", paperwork_time: "under_10" }, {}]) assert.equal(fieldPaperworkHours(a), null);
});

test("takeaways are built from this company's own answers", () => {
  const { i } = insightsFor(base);
  const text = JSON.stringify(i.takeaways);
  assert.ok(i.takeaways.length >= 4 && i.takeaways.length <= 5);
  assert.match(text, /Bayou Field Services/);
  assert.match(text, /point the same way/, "stated priority matches the strongest evidence");
  assert.match(text, /65 to 250 hours/);
  assert.match(text, /already using AI on their own/);
  assert.match(text, /within 30 to 90 days/);
  const other = insightsFor({ ...base, priority_problem: "customer_service", ai_adoption: "none", timeline: "exploring", field_employees: "none" }).i;
  assert.notDeepEqual(other.takeaways, i.takeaways);
  assert.match(JSON.stringify(other.takeaways), /differs from what your answers suggest|not the only strong signal/);
  assert.ok(!JSON.stringify(other.takeaways).includes("hours a week"));
});

test("each opportunity explains why it stood out, in their industry, with a first step", () => {
  const { i } = insightsFor(base);
  const field = i.opportunities.find((o) => o.id === "field_documentation");
  assert.match(field.why, /handwritten notes or paper forms/);
  assert.match(field.why, /frequently affects billing or reporting/);
  assert.match(field.inYourSector, /field ticket/);
  for (const o of i.opportunities) assert.ok(o.firstStep && o.why);
  assert.equal(insightsFor({ ...base, industry: "other" }).i.opportunities[0].inYourSector, null, "no invented sector example where none is written");
  const faith = insightsFor({ ...base, industry: "faith", field_employees: "none", priority_problem: "communications" }).i;
  assert.equal(faith.opportunities[0].id, "communications");
  assert.match(faith.opportunities[0].inYourSector, /weekly newsletter/);
  assert.match(faith.opportunities[0].why, /^You named "keep up with newsletters, media and communications"/);
});

test("sector applications put the relevant ones first and never name an organization or a result", () => {
  const p = sectorPatterns("industrial", ["field_documentation"]);
  assert.equal(p.items.length, 3); assert.equal(p.items[0].title, "Field tickets by voice or text"); assert.equal(p.items[0].matches, true);
  assert.deepEqual(sectorPatterns("faith", ["communications"]).items.slice(0, 2).map((x) => x.title), ["Weekly member newsletters", "Sermon-based content and devotionals"]);
  for (const q of QUESTIONS.find((x) => x.id === "industry").options) {
    const set = sectorPatterns(q.id, []);
    assert.equal(set.items.length, 3, q.id);
    assert.ok(!/\d+\s?%|\$\d/.test(JSON.stringify(set)), `${q.id} patterns must not contain figures`);
  }
});

test("research findings come only from the fixed, sourced list", () => {
  const all = Object.values(RESEARCH);
  for (const r of all) assert.ok(r.finding && r.relevance && /\b20\d\d\b/.test(r.source));
  for (const industry of ["industrial", "faith", "other"]) for (const priority of ["knowledge", "paperwork", "other"]) {
    const { i } = insightsFor({ ...base, industry, priority_problem: priority });
    assert.equal(i.research.length, 3);
    for (const r of i.research) assert.ok(all.includes(r));
    assert.equal(new Set(i.research).size, 3);
  }
  assert.ok(insightsFor(base).i.research.includes(RESEARCH.jcurve), "industrial companies get the adjustment-period finding");
});

test("insights contain no internal product names and no savings or revenue claims", () => {
  const text = JSON.stringify(insightsFor(base).i) + JSON.stringify(insightsFor({ ...base, industry: "faith", priority_problem: "communications" }).i);
  for (const name of ["QuoteFlow", "FieldIntake", "Company Mind", "Inbox Intelligence", "SmartOrder", "Industrial Demand Engine", "Managed Media"]) assert.ok(!text.includes(name), name);
  assert.ok(!/you (will|could|would) save|\$\s?\d/i.test(text));
});

test("the report builds for every industry and for edge cases", async () => {
  const cases = QUESTIONS.find((x) => x.id === "industry").options.map((o) => ({ ...base, industry: o.id }));
  cases.push({ industry: "hospitality", company_size: "11_25", objectives: ["profitability"], customer_acquisition: "predictable", sales_operations: "integrated", admin_workload: "little", workflow_coordination: "automated", field_employees: "none", knowledge: "centralized", systems_integration: "integrated", ai_adoption: "selected", barriers: ["time"], priority_problem: "other", timeline: "exploring" });
  cases.push({ industry: "other", company_size: "1_10", objectives: ["profitability"], customer_acquisition: "na", sales_operations: "na", admin_workload: "daily", workflow_coordination: "unsure", field_employees: "none", knowledge: "people", systems_integration: "unsure", ai_adoption: "unsure", barriers: ["cost", "expertise", "where_to_begin", "employee_adoption", "security", "time", "software_limits", "trusted_partner"], priority_problem: "other", priority_detail: "x".repeat(600), timeline: "six_months" });
  for (const answers of cases) {
    const { r, i } = insightsFor(answers);
    const pdf = await buildReportPdf({ contact, result: r, insights: i, dateLabel: "December 8, 2026", bookingUrl: "", siteUrl: "https://aimlouisiana.org" });
    assert.equal(Buffer.from(pdf.subarray(0, 5)).toString(), "%PDF-");
  }
});
