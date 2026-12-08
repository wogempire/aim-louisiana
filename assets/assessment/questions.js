// The Louisiana Business Modernization Index — question bank.
//
// This file is configuration. To change wording, options or scores, edit it here and
// bump QUESTION_SET_VERSION (and SCORING_VERSION in scoring.js if any `score` changes),
// so that results saved under earlier versions stay interpretable.
//
// Each option may carry a `score` from 0 to 100 (higher = more effective process).
// `score: null` means the answer is unknown or not applicable and is left out of scoring.
// Questions without a `dimension` are context only and never affect the index.

export const QUESTION_SET_VERSION = "1.0.0";

export const DIMENSIONS = [
  { id: "commercial", label: "Commercial growth and sales operations" },
  { id: "administrative", label: "Administrative efficiency" },
  { id: "field", label: "Field operations and documentation" },
  { id: "knowledge", label: "Workforce knowledge management" },
  { id: "technology", label: "Technology integration" },
];

export const QUESTIONS = [
  {
    id: "industry", type: "single",
    title: "Which industry best describes your business?",
    options: [
      { id: "manufacturing", label: "Manufacturing and fabrication" },
      { id: "oilfield", label: "Oilfield and energy services" },
      { id: "equipment", label: "Industrial equipment and distribution" },
      { id: "construction", label: "Construction and field services" },
      { id: "logistics", label: "Transportation and logistics" },
      { id: "insurance_financial", label: "Insurance and financial services" },
      { id: "professional", label: "Professional services" },
      { id: "other", label: "Other" },
    ],
  },
  {
    id: "company_size", type: "single",
    title: "How many employees does your company have?",
    options: [
      { id: "1_10", label: "1–10" }, { id: "11_25", label: "11–25" }, { id: "26_50", label: "26–50" },
      { id: "51_100", label: "51–100" }, { id: "101_250", label: "101–250" }, { id: "250_plus", label: "250+" },
    ],
  },
  {
    id: "objectives", type: "multi", max: 3,
    title: "What are your primary business objectives over the next 12 months?",
    help: "Choose up to three.",
    options: [
      { id: "acquire_customers", label: "Acquire new customers" },
      { id: "profitability", label: "Increase profitability" },
      { id: "productivity", label: "Improve employee productivity" },
      { id: "new_markets", label: "Expand into new markets" },
      { id: "reduce_costs", label: "Reduce operating costs" },
      { id: "customer_experience", label: "Improve customer experience" },
      { id: "modernize_operations", label: "Modernize business operations" },
    ],
  },
  {
    id: "customer_acquisition", type: "single", dimension: "commercial",
    title: "How consistently does your business generate new commercial opportunities?",
    options: [
      { id: "inconsistent", label: "Very inconsistently", score: 10 },
      { id: "referrals", label: "Primarily through referrals", score: 35 },
      { id: "some_process", label: "Some established sales processes", score: 65 },
      { id: "predictable", label: "Consistent and predictable", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "sales_operations", type: "single", dimension: "commercial",
    title: "How are incoming customer inquiries, proposals and quotations managed?",
    options: [
      { id: "manual", label: "Manually through email or paper", score: 10 },
      { id: "spreadsheets", label: "Spreadsheets and email", score: 35 },
      { id: "software_manual", label: "Dedicated software with manual follow-up", score: 70 },
      { id: "integrated", label: "Integrated and automated workflows", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "admin_workload", type: "single", dimension: "administrative",
    title: "How much repetitive paperwork or manual data entry does your team handle?",
    options: [
      { id: "daily", label: "A significant amount every day", score: 10 },
      { id: "weekly", label: "Several hours each week", score: 40 },
      { id: "occasional", label: "Occasionally", score: 75 },
      { id: "little", label: "Very little", score: 100 },
    ],
  },
  {
    id: "field_employees", type: "single",
    title: "Approximately how many employees regularly work outside your office or in the field?",
    options: [
      { id: "none", label: "None" }, { id: "1_10", label: "1–10" }, { id: "11_25", label: "11–25" },
      { id: "26_50", label: "26–50" }, { id: "51_100", label: "51–100" }, { id: "100_plus", label: "More than 100" },
    ],
  },
  {
    id: "field_documentation", type: "single", dimension: "field",
    showIf: { question: "field_employees", notIn: ["none"] },
    title: "How do employees currently submit service tickets, job reports, inspections or other field documentation?",
    options: [
      { id: "paper", label: "Handwritten notes or paper forms", score: 10 },
      { id: "calls_texts", label: "Phone calls, texts or emails", score: 35 },
      { id: "digital_forms", label: "Digital forms or mobile applications", score: 75 },
      { id: "integrated", label: "Integrated and automated systems", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "reporting_delays", type: "single", dimension: "field",
    showIf: { question: "field_employees", notIn: ["none"] },
    title: "How often does incomplete or delayed paperwork affect invoicing, reporting or business operations?",
    options: [
      { id: "frequently", label: "Frequently", score: 10 },
      { id: "sometimes", label: "Sometimes", score: 45 },
      { id: "rarely", label: "Rarely", score: 80 },
      { id: "never", label: "Never", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "paperwork_time", type: "single", dimension: "field",
    showIf: { question: "field_employees", notIn: ["none"] },
    title: "Approximately how much time does each field employee spend completing paperwork or reporting per working day?",
    options: [
      { id: "under_10", label: "Less than 10 minutes", score: 100 },
      { id: "10_30", label: "10–30 minutes", score: 70 },
      { id: "30_60", label: "30–60 minutes", score: 35 },
      { id: "over_60", label: "More than one hour", score: 10 },
      { id: "unsure", label: "Unsure", score: null },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "knowledge", type: "single", dimension: "knowledge",
    title: "How easily can employees access important company knowledge, procedures and technical information?",
    options: [
      { id: "people", label: "Primarily dependent on experienced employees", score: 15 },
      { id: "scattered", label: "Information is scattered across documents and folders", score: 40 },
      { id: "centralized", label: "Centralized documentation", score: 80 },
      { id: "searchable", label: "Intelligent searchable knowledge system", score: 100 },
    ],
  },
  {
    id: "systems_integration", type: "single", dimension: "technology",
    title: "How well do your existing business software systems communicate with each other?",
    options: [
      { id: "disconnected", label: "Mostly disconnected", score: 10 },
      { id: "manual_transfers", label: "Significant manual data transfers", score: 35 },
      { id: "partial", label: "Partially integrated", score: 65 },
      { id: "integrated", label: "Well integrated", score: 100 },
      { id: "unsure", label: "Unsure", score: null },
    ],
  },
  {
    // Context only. Businesses are not marked down for not using AI: the index reflects
    // how well processes work, not AI adoption for its own sake.
    id: "ai_adoption", type: "single",
    title: "How is your business currently using artificial intelligence?",
    options: [
      { id: "none", label: "Not currently using AI" },
      { id: "experimenting", label: "Individual employees are experimenting" },
      { id: "selected", label: "Using AI for selected business workflows" },
      { id: "integrated", label: "AI is integrated across key business processes" },
      { id: "unsure", label: "Unsure" },
    ],
  },
  {
    id: "barriers", type: "multi",
    title: "What are your biggest barriers to adopting new technology?",
    help: "Choose all that apply.",
    options: [
      { id: "cost", label: "Implementation costs" },
      { id: "expertise", label: "Lack of technical expertise" },
      { id: "where_to_begin", label: "Uncertainty about where to begin" },
      { id: "employee_adoption", label: "Employee adoption" },
      { id: "security", label: "Data security and privacy" },
      { id: "time", label: "Time required to implement" },
      { id: "software_limits", label: "Existing software limitations" },
      { id: "trusted_partner", label: "Difficulty finding a trusted implementation partner" },
    ],
  },
  {
    id: "priority_problem", type: "single", freeText: { id: "priority_detail", label: "Anything you would like to add? (optional)", maxLength: 600 },
    title: "If you could solve one major business challenge tomorrow, what would it be?",
    options: [
      { id: "more_business", label: "Generate more commercial business" },
      { id: "sales_followup", label: "Improve sales follow-up and quotations" },
      { id: "paperwork", label: "Eliminate repetitive paperwork" },
      { id: "field_docs", label: "Improve field documentation" },
      { id: "knowledge", label: "Preserve employee knowledge" },
      { id: "customer_service", label: "Improve customer service" },
      { id: "reduce_costs", label: "Reduce operational costs" },
      { id: "connect_systems", label: "Connect existing business systems" },
      { id: "other", label: "Other" },
    ],
  },
  {
    id: "timeline", type: "single",
    title: "When would you ideally begin addressing these opportunities?",
    options: [
      { id: "immediately", label: "Immediately" },
      { id: "30_90_days", label: "Within 30–90 days" },
      { id: "six_months", label: "Within six months" },
      { id: "exploring", label: "Just exploring" },
    ],
  },
];
