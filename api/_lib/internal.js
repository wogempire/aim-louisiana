// INTERNAL ONLY. Never import this file from anything under /assets — it must not reach the browser.
// Maps assessment answers to internal opportunity indicators and solution categories.
import { opportunityEvidence } from "../../assets/assessment/scoring.js";
import { QUESTIONS } from "../../assets/assessment/questions.js";

// Public opportunity area -> internal solution category (product names stay internal).
export const SOLUTION_CATEGORIES = {
  commercial_pipeline: "Industrial Demand Engine",
  quoting_followup: "QuoteFlow",
  communications: "Managed Media & Communications",
  workflow_coordination: "Custom AI modernization",
  field_documentation: "FieldIntake HQ",
  knowledge_capture: "Company Mind Industrial",
  admin_automation: "Inbox Intelligence",
  order_processing: "SmartOrder",
  systems_integration: "Custom AI modernization",
  customer_service: "Custom AI modernization",
};

const URGENCY = { immediately: 100, "30_90_days": 75, six_months: 40, exploring: 10 };
const SIZE = { "1_10": 20, "11_25": 40, "26_50": 60, "51_100": 80, "101_250": 100, "250_plus": 100 };

export function internalIndicators(answers) {
  // Severity of business pain: how far the scored answers sit below a well-run process.
  const scores = [];
  for (const q of QUESTIONS) {
    if (!q.dimension) continue;
    const o = q.options.find((x) => x.id === answers[q.id]);
    if (o && typeof o.score === "number") scores.push(o.score);
  }
  const painSeverity = scores.length ? Math.round(100 - scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const urgency = URGENCY[answers.timeline] ?? null;
  const size = SIZE[answers.company_size] ?? 40;
  const priorityScore = Math.round(0.45 * (urgency ?? 25) + 0.35 * (painSeverity ?? 40) + 0.2 * size);
  const consultationPriority = priorityScore >= 65 ? "high" : priorityScore >= 40 ? "medium" : "standard";

  const tags = opportunityEvidence(answers)
    .filter((o) => o.weight > 0)
    .map((o) => ({ opportunity: o.id, solutionCategory: SOLUTION_CATEGORIES[o.id], weight: o.weight, evidence: o.evidence }));
  if (answers.priority_detail || (answers.barriers || []).includes("software_limits") || answers.priority_problem === "other") {
    if (!tags.some((t) => t.solutionCategory === "Custom AI modernization")) {
      tags.push({ opportunity: "custom", solutionCategory: "Custom AI modernization", weight: 1, evidence: ["priority_problem", "barriers"].filter((k) => answers[k]) });
    }
  }
  return { painSeverity, urgency, priorityScore, consultationPriority, tags };
}
