// The Louisiana Organizational Modernization Index — question bank.
//
// This file is configuration. To change wording, options or scores, edit it here and
// bump QUESTION_SET_VERSION (and SCORING_VERSION in scoring.js if any `score` changes),
// so that results saved under earlier versions stay interpretable.
//
// Each option may carry a `score` from 0 to 100 (higher = more effective process).
// `score: null` means the answer is unknown or not applicable and is left out of scoring.
// Questions without a `dimension` are context only and never affect the index.
//
// `bySector` re-words a question (title and option labels) for one kind of organization.
// It never changes option ids or scores, so every sector is scored on the same scale.

export const QUESTION_SET_VERSION = "2.0.0";

export const SECTORS = [
  { id: "industrial", label: "Industrial and manufacturing", short: "Industrial & Manufacturing" },
  { id: "business", label: "Business and professional services", short: "Business & Professional Services" },
  { id: "faith", label: "Faith and community organizations", short: "Faith & Community Organizations" },
  { id: "healthcare", label: "Healthcare and wellness", short: "Healthcare & Wellness" },
  { id: "education", label: "Education and workforce", short: "Education & Workforce" },
  { id: "hospitality", label: "Hospitality and local commerce", short: "Hospitality & Local Commerce" },
  { id: "other", label: "Other", short: "Other organizations" },
];

export const DIMENSIONS = [
  { id: "growth", label: "Growth, outreach and engagement" },
  { id: "administrative", label: "Administrative efficiency" },
  { id: "operations", label: "Operational workflows" },
  { id: "knowledge", label: "People and institutional knowledge" },
  { id: "technology", label: "Technology readiness" },
];

export const QUESTIONS = [
  {
    // The question id stays "industry" so saved records keep one column for sector.
    id: "industry", type: "single",
    title: "Which best describes your organization?",
    options: SECTORS.map((s) => ({ id: s.id, label: s.label })),
  },
  {
    id: "company_size", type: "single",
    title: "How many people work in your organization?",
    bySector: { faith: { title: "How many staff and regular volunteers serve in your organization?" } },
    options: [
      { id: "1_10", label: "1–10" }, { id: "11_25", label: "11–25" }, { id: "26_50", label: "26–50" },
      { id: "51_100", label: "51–100" }, { id: "101_250", label: "101–250" }, { id: "250_plus", label: "250+" },
    ],
  },
  {
    id: "objectives", type: "multi", max: 3,
    title: "What are your primary objectives over the next 12 months?",
    help: "Choose up to three.",
    bySector: {
      industrial: { labels: { acquire_customers: "Acquire new customers", new_markets: "Expand into new markets", customer_experience: "Improve customer experience" } },
      business: { labels: { acquire_customers: "Acquire new clients", customer_experience: "Improve client experience" } },
      faith: { labels: { acquire_customers: "Reach and welcome new people", profitability: "Strengthen financial sustainability", productivity: "Free up staff and volunteer time", new_markets: "Extend outreach into the community", customer_experience: "Improve member engagement" } },
      healthcare: { labels: { acquire_customers: "Reach new patients", new_markets: "Expand services or locations", customer_experience: "Improve patient experience" } },
      education: { labels: { acquire_customers: "Reach more students or participants", profitability: "Strengthen financial sustainability", new_markets: "Add programs or locations", customer_experience: "Improve the student experience" } },
      hospitality: { labels: { acquire_customers: "Bring in new customers and guests", customer_experience: "Improve guest experience" } },
    },
    options: [
      { id: "acquire_customers", label: "Reach new customers, clients or members" },
      { id: "profitability", label: "Increase profitability" },
      { id: "productivity", label: "Improve staff productivity" },
      { id: "new_markets", label: "Expand reach or services" },
      { id: "reduce_costs", label: "Reduce operating costs" },
      { id: "customer_experience", label: "Improve the experience of the people you serve" },
      { id: "modernize_operations", label: "Modernize operations" },
    ],
  },
  {
    id: "customer_acquisition", type: "single", dimension: "growth",
    title: "How consistently does your organization bring in new business or new people?",
    bySector: {
      industrial: { title: "How consistently does your business generate new commercial opportunities?" },
      business: { title: "How consistently does your firm generate new client opportunities?" },
      faith: { title: "How consistently does your organization reach and connect with new people?", labels: { referrals: "Mostly through personal invitation and word of mouth", some_process: "Some organized outreach", predictable: "Consistent, planned outreach" } },
      healthcare: { title: "How consistently does your practice attract new patients?", labels: { some_process: "Some organized patient outreach" } },
      education: { title: "How consistently does your institution attract new students or participants?", labels: { referrals: "Primarily through word of mouth", some_process: "Some organized recruitment" } },
      hospitality: { title: "How consistently does your business bring in new customers?", labels: { referrals: "Mostly word of mouth and walk-ins", some_process: "Some regular marketing" } },
    },
    options: [
      { id: "inconsistent", label: "Very inconsistently", score: 10 },
      { id: "referrals", label: "Primarily through referrals", score: 35 },
      { id: "some_process", label: "Some established processes", score: 65 },
      { id: "predictable", label: "Consistent and predictable", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "sales_operations", type: "single", dimension: "growth",
    title: "How are incoming inquiries and follow-up managed?",
    bySector: {
      industrial: { title: "How are incoming customer inquiries, proposals and quotations managed?" },
      business: { title: "How are new client inquiries, proposals and follow-up managed?" },
      faith: { title: "How are visitor inquiries, care requests and new-member follow-up managed?" },
      healthcare: { title: "How are new patient inquiries and appointment requests managed?" },
      education: { title: "How are enrollment inquiries and applications managed?" },
      hospitality: { title: "How are bookings, event inquiries and customer messages managed?" },
    },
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
    id: "workflow_coordination", type: "single", dimension: "operations",
    title: "How are recurring tasks, schedules and handoffs between people managed?",
    bySector: {
      industrial: { title: "How are jobs, schedules and handoffs between office, shop and field managed?" },
      faith: { title: "How are services, events, volunteers and ministry schedules coordinated?" },
      healthcare: { title: "How are appointments, staff schedules and handoffs between team members managed?" },
      education: { title: "How are class schedules, programs and handoffs between departments managed?" },
      hospitality: { title: "How are staff schedules, orders or bookings and daily handoffs managed?" },
    },
    options: [
      { id: "memory", label: "Mostly from memory and conversation", score: 10 },
      { id: "paper", label: "Paper, whiteboards or scattered spreadsheets", score: 35 },
      { id: "shared_tools", label: "Shared digital tools, coordinated by hand", score: 70 },
      { id: "automated", label: "Connected systems with automatic reminders and handoffs", score: 100 },
      { id: "unsure", label: "Unsure", score: null },
    ],
  },
  {
    id: "field_employees", type: "single",
    title: "Approximately how many people regularly work away from your main location or in the field?",
    bySector: { industrial: { title: "Approximately how many employees regularly work outside your office or in the field?" } },
    options: [
      { id: "none", label: "None" }, { id: "1_10", label: "1–10" }, { id: "11_25", label: "11–25" },
      { id: "26_50", label: "26–50" }, { id: "51_100", label: "51–100" }, { id: "100_plus", label: "More than 100" },
    ],
  },
  {
    id: "field_documentation", type: "single", dimension: "operations",
    showIf: { question: "field_employees", notIn: ["none"] },
    title: "How do they currently submit reports, visit notes or other documentation from the field?",
    bySector: { industrial: { title: "How do employees currently submit service tickets, job reports, inspections or other field documentation?" } },
    options: [
      { id: "paper", label: "Handwritten notes or paper forms", score: 10 },
      { id: "calls_texts", label: "Phone calls, texts or emails", score: 35 },
      { id: "digital_forms", label: "Digital forms or mobile applications", score: 75 },
      { id: "integrated", label: "Integrated and automated systems", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "reporting_delays", type: "single", dimension: "operations",
    showIf: { question: "field_employees", notIn: ["none"] },
    title: "How often does incomplete or delayed paperwork affect billing, reporting or day-to-day operations?",
    bySector: { industrial: { title: "How often does incomplete or delayed paperwork affect invoicing, reporting or business operations?" } },
    options: [
      { id: "frequently", label: "Frequently", score: 10 },
      { id: "sometimes", label: "Sometimes", score: 45 },
      { id: "rarely", label: "Rarely", score: 80 },
      { id: "never", label: "Never", score: 100 },
      { id: "na", label: "Not applicable", score: null },
    ],
  },
  {
    id: "paperwork_time", type: "single", dimension: "operations",
    showIf: { question: "field_employees", notIn: ["none"] },
    title: "Approximately how much time does each person in the field spend on paperwork or reporting per working day?",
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
    title: "How easily can your people access important organizational knowledge, procedures and information?",
    bySector: { faith: { labels: { people: "Primarily dependent on long-serving staff and volunteers" } } },
    options: [
      { id: "people", label: "Primarily dependent on experienced employees", score: 15 },
      { id: "scattered", label: "Information is scattered across documents and folders", score: 40 },
      { id: "centralized", label: "Centralized documentation", score: 80 },
      { id: "searchable", label: "Intelligent searchable knowledge system", score: 100 },
    ],
  },
  {
    id: "systems_integration", type: "single", dimension: "technology",
    title: "How well do your existing software systems communicate with each other?",
    options: [
      { id: "disconnected", label: "Mostly disconnected", score: 10 },
      { id: "manual_transfers", label: "Significant manual data transfers", score: 35 },
      { id: "partial", label: "Partially integrated", score: 65 },
      { id: "integrated", label: "Well integrated", score: 100 },
      { id: "unsure", label: "Unsure", score: null },
    ],
  },
  {
    // Context only. Organizations are not marked down for not using AI: the index reflects
    // how well processes work, not AI adoption for its own sake.
    id: "ai_adoption", type: "single",
    title: "How is your organization currently using artificial intelligence?",
    options: [
      { id: "none", label: "Not currently using AI" },
      { id: "experimenting", label: "Individual people are experimenting" },
      { id: "selected", label: "Using AI for selected workflows" },
      { id: "integrated", label: "AI is integrated across key processes" },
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
      { id: "employee_adoption", label: "Adoption by staff or volunteers" },
      { id: "security", label: "Data security and privacy" },
      { id: "time", label: "Time required to implement" },
      { id: "software_limits", label: "Existing software limitations" },
      { id: "trusted_partner", label: "Difficulty finding a trusted implementation partner" },
    ],
  },
  {
    id: "priority_problem", type: "single",
    freeText: { id: "priority_detail", label: "Anything you would like to add? (optional)", maxLength: 600, hint: "Please do not include patient, member, financial or other confidential information about individuals." },
    title: "If you could solve one major challenge tomorrow, what would it be?",
    bySector: {
      industrial: { labels: { more_business: "Generate more commercial business", sales_followup: "Improve sales follow-up and quotations", field_docs: "Improve field documentation", knowledge: "Preserve employee knowledge", customer_service: "Improve customer service" } },
      business: { labels: { more_business: "Win more clients", sales_followup: "Improve client intake and follow-up", customer_service: "Improve client service" } },
      faith: { labels: { more_business: "Reach and engage more people", sales_followup: "Improve visitor and new-member follow-up", customer_service: "Improve communication with members", communications: "Keep up with newsletters, media and communications" } },
      healthcare: { labels: { more_business: "Attract and retain patients", sales_followup: "Improve patient inquiry and scheduling follow-up", customer_service: "Improve patient communication" } },
      education: { labels: { more_business: "Attract and retain students", sales_followup: "Improve enrollment follow-up", customer_service: "Improve communication with students and families" } },
      hospitality: { labels: { more_business: "Bring in more customers", sales_followup: "Improve booking and inquiry follow-up", customer_service: "Improve customer service" } },
    },
    options: [
      { id: "more_business", label: "Reach more customers, clients or members" },
      { id: "sales_followup", label: "Improve inquiry follow-up" },
      { id: "communications", label: "Keep up with content and communications" },
      { id: "paperwork", label: "Eliminate repetitive paperwork" },
      { id: "field_docs", label: "Improve reporting from the field" },
      { id: "knowledge", label: "Preserve institutional knowledge" },
      { id: "customer_service", label: "Improve service to the people we serve" },
      { id: "reduce_costs", label: "Reduce operating costs" },
      { id: "connect_systems", label: "Connect existing systems" },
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
