// Turns one company's answers into report content that is specific to them.
//
// Rules this file keeps:
//   * Every statement about the company comes from an answer they gave. Nothing is inferred
//     about revenue, savings or outcomes.
//   * The only arithmetic is on ranges the visitor selected, and it is labelled as time
//     currently spent, never as a saving.
//   * Research findings are fixed, sourced summaries of published studies. They are not AIM
//     Louisiana client results and are labelled that way in the report.
import { answerLabels } from "../../assets/assessment/scoring.js";

const list = (items) => items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// ---- what each answer says, in a sentence fragment ("You told us that ...") ----
const FACTS = {
  customer_acquisition: { inconsistent: "new commercial opportunities arrive very inconsistently", referrals: "new business comes primarily through referrals" },
  sales_operations: { manual: "inquiries, proposals and quotations are managed by hand through email or paper", spreadsheets: "inquiries and quotations are tracked in spreadsheets and email", software_manual: "you have dedicated sales software but follow-up is still manual" },
  admin_workload: { daily: "your team handles a significant amount of repetitive paperwork every day", weekly: "your team spends several hours each week on repetitive paperwork" },
  field_documentation: { paper: "field documentation is submitted on handwritten notes or paper forms", calls_texts: "field documentation comes in by phone call, text or email" },
  reporting_delays: { frequently: "incomplete or delayed paperwork frequently affects invoicing or reporting", sometimes: "incomplete or delayed paperwork sometimes affects invoicing or reporting" },
  paperwork_time: { over_60: "each field employee spends more than an hour a day on paperwork", "30_60": "each field employee spends 30 to 60 minutes a day on paperwork" },
  knowledge: { people: "company knowledge depends mainly on experienced employees", scattered: "company information is scattered across documents and folders" },
  systems_integration: { disconnected: "your business systems are mostly disconnected", manual_transfers: "data is moved between your systems by hand" },
};

const PRIORITY_TO_OPPORTUNITY = { more_business: "commercial_pipeline", sales_followup: "quoting_followup", paperwork: "admin_automation", field_docs: "field_documentation", knowledge: "knowledge_capture", customer_service: "customer_service", reduce_costs: "admin_automation", connect_systems: "systems_integration" };

// ---- what the opportunity looks like in their industry ----
const INDUSTRY_EXAMPLES = {
  commercial_pipeline: {
    manufacturing: "For a fabrication or manufacturing shop this usually means knowing which plants, contractors and OEMs buy the kind of work you do, and reaching their buyers before the bid list is set.",
    oilfield: "For an oilfield or energy service company this usually means tracking operator and contractor activity in your basin and getting in front of the right superintendent or procurement lead early.",
    equipment: "For an equipment supplier or distributor this usually means spotting accounts whose orders have slowed, and identifying new facilities and contractors in your territory.",
    construction: "For a construction or field service firm this usually means seeing upcoming bids and repeat-client work sooner, so estimating time goes to jobs you can win.",
    logistics: "For a transportation or logistics company this usually means identifying shippers with lanes that fit your equipment and keeping in regular contact with their dispatch and procurement staff.",
  },
  quoting_followup: {
    manufacturing: "In a fabrication shop the delay is usually between the RFQ arriving with drawings attached and an estimator finding time to price it. Requests that sit for days often go to whoever answered first.",
    oilfield: "In oilfield services, requests often arrive by text or phone from the field with partial details. Each one needs to become a priced, trackable quotation without someone re-typing it.",
    equipment: "For a distributor, most requests are for parts and equipment you have quoted before. Past quotes and current pricing can be matched to a new request in seconds instead of looked up by hand.",
    construction: "For a contractor, bid requests arrive with plans, specifications and addenda. Pulling scope and quantities out of those documents is where estimating hours go.",
    logistics: "For a carrier or logistics firm, rate requests are time-sensitive. A quote that goes out in minutes and is followed up the same day wins freight that a next-morning reply does not.",
  },
  field_documentation: {
    manufacturing: "For shops with installation or service crews, this is the job ticket, the punch list and the sign-off that the office needs before it can invoice.",
    oilfield: "In oilfield services this is the field ticket: hours, equipment, materials and the customer signature. A ticket that is late or missing a line delays the invoice and invites a dispute.",
    equipment: "For equipment suppliers this is the service report and parts-used record from the technician, which drives both the invoice and the warranty file.",
    construction: "For contractors this is the daily report, time and material record and inspection form. When they arrive days late, billing and change orders slip with them.",
    logistics: "For carriers this is the proof of delivery, inspection report and accessorial record. Billing cannot start until they are in the office and legible.",
  },
  knowledge_capture: {
    manufacturing: "In a shop this is the setup that only one machinist knows, the customer quirk that only one estimator remembers, and the reason a past job was priced the way it was.",
    oilfield: "In oilfield services this is the procedure, the well-site lesson and the customer requirement that live with your most senior hands and leave when they do.",
    equipment: "For a distributor this is cross-reference knowledge: which part replaces which, what fits what, and which customer runs which equipment.",
    construction: "For a contractor this is the estimator's rules of thumb and the superintendent's sequencing know-how, which new hires take years to absorb.",
    logistics: "For a carrier this is customer-specific delivery requirements, lane knowledge and the exceptions a veteran dispatcher handles without thinking.",
  },
  admin_automation: {
    manufacturing: "In a manufacturing office this is typically order entry, job packets, certifications and customer paperwork that are re-typed from email attachments.",
    oilfield: "In an oilfield service office this is typically ticket entry, invoice backup, compliance paperwork and customer portal uploads.",
    equipment: "For a distributor this is typically order entry, vendor acknowledgements, pricing updates and returns paperwork.",
    construction: "For a contractor this is typically submittals, pay applications, insurance certificates and subcontractor paperwork.",
    logistics: "For a carrier this is typically load entry, rate confirmations, billing packets and carrier or driver compliance files.",
  },
  systems_integration: {
    manufacturing: "In manufacturing the usual gap is between quoting, the shop schedule or ERP, and accounting, with the same job keyed into each.",
    oilfield: "In oilfield services the usual gap is between field tickets, dispatch and invoicing, plus each customer's own portal.",
    equipment: "For a distributor the usual gap is between inventory, order entry, the website or customer portal, and accounting.",
    construction: "For a contractor the usual gap is between estimating, project management and job-cost accounting.",
    logistics: "For a carrier the usual gap is between dispatch, tracking or ELD data, and billing.",
  },
};

// ---- well-known ways companies in each industry are applying AI ----
// General descriptions of common practice. No company is named and no result is claimed.
// `fits` links a pattern to an opportunity area so the most relevant ones are listed first.
const INDUSTRY_PATTERNS = {
  manufacturing: { label: "manufacturers and fabricators", items: [
    { fits: "quoting_followup", title: "Quoting from drawings and RFQs", how: "Shops are using AI to read incoming RFQ packages, pull out materials, quantities and tolerances, and match them against past jobs, so an estimator starts from a draft instead of a blank sheet." },
    { fits: "knowledge_capture", title: "Work instructions on demand", how: "Setup sheets, procedures and tribal knowledge are being loaded into an assistant that machinists and welders can ask in plain language at the machine." },
    { fits: "admin_automation", title: "Certifications and job paperwork", how: "Material certs, inspection reports and customer documentation packages are assembled automatically from records the shop already keeps." },
    { fits: "systems_integration", title: "Maintenance and downtime", how: "Machine logs and maintenance notes are analysed to flag equipment that is trending toward a failure before it stops a job." },
  ] },
  oilfield: { label: "oilfield and energy service companies", items: [
    { fits: "field_documentation", title: "Field tickets by voice or text", how: "Crews dictate or text the day's hours, equipment and materials. AI turns that into a complete, structured ticket and asks for anything missing before the crew leaves location." },
    { fits: "admin_automation", title: "Invoice backup", how: "Tickets, approvals and supporting documents are matched and packaged for each customer's requirements, including operator portals, without manual assembly." },
    { fits: "knowledge_capture", title: "Procedures and lessons learned", how: "Job procedures, safety requirements and past job notes are made searchable so a newer hand can get the answer a senior one would give." },
    { fits: "commercial_pipeline", title: "Tracking activity", how: "Public permit, rig and project information is monitored to show where work is coming before the call for bids." },
  ] },
  equipment: { label: "industrial equipment suppliers and distributors", items: [
    { fits: "order_processing", title: "Purchase orders without re-keying", how: "Incoming purchase orders in any format are read, checked against pricing and stock, and entered into the order system, with exceptions sent to a person." },
    { fits: "quoting_followup", title: "Instant parts quotes", how: "Requests are matched to part numbers, cross-references and past quotes, so inside sales can answer in minutes and follow up on schedule." },
    { fits: "knowledge_capture", title: "Cross-reference and fitment lookup", how: "Catalogues, manuals and the experience of long-serving counter staff are made searchable for the whole team." },
    { fits: "commercial_pipeline", title: "Account watch", how: "Order history is analysed to flag customers whose buying has slowed and accounts that are due for reorder." },
  ] },
  construction: { label: "construction and field service firms", items: [
    { fits: "field_documentation", title: "Daily reports from the field", how: "Superintendents and technicians record a short voice note and photos. AI produces the daily report, time and material record or service report from it." },
    { fits: "quoting_followup", title: "Faster estimating", how: "Plans and specifications are read to draft scope, quantities and bid clarifications, which estimators then check and price." },
    { fits: "admin_automation", title: "Submittals, RFIs and pay applications", how: "Routine project paperwork is drafted from the project record and routed for review instead of written from scratch." },
    { fits: "knowledge_capture", title: "Safety and procedure lookup", how: "Safety plans, manufacturer instructions and company standards are available to crews by asking a question on a phone." },
  ] },
  logistics: { label: "transportation and logistics companies", items: [
    { fits: "admin_automation", title: "Load entry from email", how: "Tenders and rate confirmations that arrive by email are read and entered into the dispatch system automatically." },
    { fits: "field_documentation", title: "Proof of delivery and billing packets", how: "Delivery documents are captured from a driver's phone, checked for completeness and attached to the invoice the same day." },
    { fits: "quoting_followup", title: "Rate quotes in minutes", how: "Quote requests are answered from lane history and current costs, then followed up automatically." },
    { fits: "customer_service", title: "Proactive status updates", how: "Customers receive shipment updates and exception notices without having to call dispatch." },
  ] },
  insurance_financial: { label: "insurance and financial service firms", items: [
    { fits: "admin_automation", title: "Application and document intake", how: "Forms and supporting documents are read, checked for missing items and entered into the agency or carrier system." },
    { fits: "commercial_pipeline", title: "Lead response and follow-up", how: "New inquiries are answered immediately, qualified and scheduled, with follow-up that does not depend on someone remembering." },
    { fits: "customer_service", title: "Client service", how: "Routine policy and account questions are answered quickly, with anything complex handed to a licensed person." },
    { fits: "knowledge_capture", title: "Product and compliance lookup", how: "Carrier guidelines, product details and compliance rules are searchable in plain language." },
  ] },
  professional: { label: "professional service firms", items: [
    { fits: "admin_automation", title: "First drafts", how: "Proposals, reports, correspondence and meeting notes are drafted from the firm's own templates and past work, then edited by a professional." },
    { fits: "knowledge_capture", title: "Firm knowledge search", how: "Past projects, precedents and internal guidance are searchable across the firm." },
    { fits: "commercial_pipeline", title: "Business development", how: "Prospects are researched and outreach is prepared in a fraction of the time, so partners spend their time on conversations." },
    { fits: "customer_service", title: "Client intake", how: "New-client information is collected and organised before the first meeting." },
  ] },
  other: { label: "established businesses", items: [
    { fits: "commercial_pipeline", title: "Inquiry response", how: "Every inquiry is answered promptly, qualified and routed, whatever the hour." },
    { fits: "admin_automation", title: "Document handling", how: "Incoming documents are read and the details entered into business systems without re-typing." },
    { fits: "knowledge_capture", title: "Company knowledge search", how: "Procedures and know-how are searchable in plain language by anyone who needs them." },
    { fits: "quoting_followup", title: "Quotes and follow-up", how: "Quotations are drafted from past work and followed up on a schedule." },
  ] },
};

/** Up to three common applications for this industry, most relevant to this company first. */
export function industryPatterns(industry, opportunityIds) {
  const set = INDUSTRY_PATTERNS[industry] || INDUSTRY_PATTERNS.other;
  const rank = (item) => { const i = opportunityIds.indexOf(item.fits); return i === -1 ? 99 : i; };
  const items = [...set.items].sort((x, y) => rank(x) - rank(y)).slice(0, 3)
    .map((item) => ({ title: item.title, how: item.how, matches: opportunityIds.includes(item.fits) }));
  return { label: set.label, items };
}

// ---- a first step that costs nothing and can be done this week ----
const FIRST_STEPS = {
  commercial_pipeline: "List your ten best customers and write down what they have in common: industry, size, location, what they buy. That description is the target for everything that follows.",
  quoting_followup: "Pull the last 20 quotation requests. For each, note how long the reply took and whether anyone followed up. The pattern will show where requests stall.",
  field_documentation: "Take last month's field tickets or reports and count how many arrived late, incomplete or needed a call back to the field. That number is your baseline.",
  knowledge_capture: "Name the three people whose absence would hurt most, and for each, the questions others bring to them every week. Those questions are what to capture first.",
  admin_automation: "Ask each person in the office which task they re-type or re-enter most often, and roughly how long it takes each week. Rank the answers.",
  order_processing: "Count the purchase orders received last month and how they arrived (email, PDF, portal, phone). The most common format is where to start.",
  systems_integration: "Sketch which system holds each piece of information about a single job, and mark every point where someone copies it from one to another.",
  customer_service: "Review last month's customer calls and emails and group them by what was asked. Questions that repeat are the ones to answer faster.",
};

const BARRIER_RESPONSES = {
  cost: "Implementation costs. Start with one process, not a company-wide program. The preliminary consultation is complimentary and any implementation is scoped and priced separately, so you see the cost before committing to it.",
  expertise: "Lack of technical expertise. None is assumed. A well-chosen first project is run by the people who already do the work, with the technical setup handled for them.",
  where_to_begin: "Uncertainty about where to begin. That is what the priorities in this report are for: begin with the first opportunity listed and the first step shown beside it.",
  employee_adoption: "Employee adoption. Adoption follows usefulness. Choose a first project that removes a task people already dislike, and involve the people who do that task in designing it.",
  security: "Data security and privacy. Decide up front which information may and may not be used with AI tools, and prefer tools that keep your data inside systems you control. This should be settled before any project starts.",
  time: "Time required to implement. Keep the first project small enough to finish in weeks. A project that takes a year to show anything is the wrong first project.",
  software_limits: "Existing software limitations. Many improvements sit alongside the software you already own rather than replacing it. Which of your systems can be connected is one of the first things a consultation establishes.",
  trusted_partner: "Difficulty finding a trusted implementation partner. Ask any partner for a fixed scope, a fixed price and a small first project before a larger one. Apply the same test to us.",
};

// ---- published research (fixed text; verified against the sources named) ----
export const RESEARCH = {
  support: {
    finding: "Across 5,172 customer-support agents, access to an AI assistant raised issues resolved per hour by about 15% on average. Less experienced agents gained the most; the most experienced gained little.",
    relevance: "Why it matters here: the tool worked by spreading the habits of the best performers to everyone else, which is the same problem as knowledge that lives with a few experienced people.",
    source: "Brynjolfsson, Li and Raymond, \"Generative AI at Work\", The Quarterly Journal of Economics, 2025.",
  },
  writing: {
    finding: "In a controlled experiment with 453 professionals, those given an AI writing assistant finished business writing tasks in 40% less time, and independent evaluators rated their work 18% higher.",
    relevance: "Why it matters here: quotations, follow-up emails, reports and job paperwork are largely writing tasks of this kind.",
    source: "Noy and Zhang, \"Experimental evidence on the productivity effects of generative artificial intelligence\", Science, 2023.",
  },
  hours: {
    finding: "In a nationally representative U.S. survey, workers who used generative AI reported saving 5.4% of their work hours, about 2.2 hours in a 40-hour week. Those who used it daily saved the most.",
    relevance: "Why it matters here: these are self-reported averages across all kinds of work, a realistic baseline for general office use rather than a best case.",
    source: "Bick, Blandin and Deming, \"The Impact of Generative AI on Work Productivity\", Federal Reserve Bank of St. Louis, 2025.",
  },
  jcurve: {
    finding: "A U.S. Census Bureau study of American manufacturers found that adopting AI in production brought short-term performance losses before longer-term gains. Firms that got through the adjustment tended to outperform those that did not adopt.",
    relevance: "Why it matters here: expect a learning period. This is the reason to begin with a small, contained project instead of changing core operations all at once.",
    source: "McElheran, Yang, Kroff and Brynjolfsson, \"The Rise of Industrial AI in America\", U.S. Census Bureau Center for Economic Studies working paper CES-25-27, 2025.",
  },
};

const FIELD_BANDS = { "1_10": [1, 10], "11_25": [11, 25], "26_50": [26, 50], "51_100": [51, 100], "100_plus": [100, null] };
const MINUTE_BANDS = { "10_30": [10, 30], "30_60": [30, 60], over_60: [60, null] };

/** Field time currently spent on paperwork, from the two ranges the visitor selected. */
export function fieldPaperworkHours(answers) {
  const staff = FIELD_BANDS[answers.field_employees], mins = MINUTE_BANDS[answers.paperwork_time];
  if (!staff || !mins) return null;
  const low = Math.round((staff[0] * mins[0] * 5) / 60);
  const high = staff[1] && mins[1] ? Math.round((staff[1] * mins[1] * 5) / 60) : null;
  const staffText = staff[1] ? `between ${staff[0]} and ${staff[1]}` : `more than ${staff[0]}`;
  const minsText = mins[1] ? `${mins[0]} to ${mins[1]} minutes` : "more than an hour";
  const hours = high ? `roughly ${low} to ${high} hours` : `at least ${low} hours`;
  return {
    low, high,
    text: `You told us you have ${staffText} field employees, each spending ${minsText} a day on paperwork. Over a five-day week that is ${hours} of field time every week.`,
    caveat: "This is time currently spent, calculated from the ranges you selected and assuming a five-day week. It is not an estimate of savings.",
  };
}

function evidenceSentence(opportunity, answers) {
  const facts = [];
  for (const q of opportunity.evidence) {
    const fact = FACTS[q]?.[answers[q]];
    if (fact) facts.push(fact);
  }
  if (opportunity.evidence.includes("priority_problem") && PRIORITY_TO_OPPORTUNITY[answers.priority_problem] === opportunity.id) {
    facts.push(`you named "${lower(answerLabels("priority_problem", answers)[0])}" as the one challenge you would solve tomorrow`);
  }
  if (opportunity.evidence.includes("industry") && opportunity.id === "order_processing") facts.push("you work in industrial equipment and distribution, where order volume is high");
  if (opportunity.evidence.includes("barriers") && (answers.barriers || []).includes("software_limits")) facts.push("you named existing software limitations as a barrier");
  if (opportunity.evidence.includes("objectives")) {
    const map = { commercial_pipeline: ["acquire_customers", "new_markets"], customer_service: ["customer_experience"] }[opportunity.id] || [];
    const picked = (answers.objectives || []).filter((o) => map.includes(o));
    if (picked.length) facts.push(`it supports your stated objective to ${list(answerLabels("objectives", { objectives: picked }).map(lower))}`);
  }
  return facts.length ? `You told us that ${list(facts.map((f, i) => (i === 0 ? f : (f.startsWith("it ") || f.startsWith("you ") ? f : `that ${f}`))))}.` : null;
}

export function buildInsights(result, contact) {
  const a = result.answers;
  const company = contact.company;
  const dims = Object.values(result.dimensions).filter((d) => d.score !== null);
  const sorted = [...dims].sort((x, y) => x.score - y.score);
  const strengths = dims.filter((d) => d.score >= 65).sort((x, y) => y.score - x.score);
  const top = result.opportunities;
  const industry = a.industry;
  const takeaways = [];

  // 1. Where they stand
  if (dims.length >= 2) {
    const weakest = sorted[0], strongest = sorted[sorted.length - 1];
    if (result.overall >= 85) {
      takeaways.push({ title: "Your processes are already working well.", body: `Your dimensions scored between ${weakest.score} and ${strongest.score}. The gains available to ${company} are refinements, not repairs${weakest.score < strongest.score ? `, and ${lower(weakest.label)} is the place to look first` : ""}.` });
    } else if (strongest.score - weakest.score >= 15) {
      takeaways.push({ title: `Your widest gap is ${lower(weakest.label)}.`, body: `It scored ${weakest.score} out of 100, against ${strongest.score} for ${lower(strongest.label)}, your strongest area. The distance between the two is where ${company} has the most room to improve.` });
    } else if (result.overall < 65) {
      takeaways.push({ title: "The opportunity is spread evenly across the business.", body: `Your dimensions scored between ${weakest.score} and ${strongest.score}. No single area is dragging the rest down, so the order you tackle them in can follow your own priorities.` });
    } else {
      takeaways.push({ title: "Your processes are already working well.", body: `Your dimensions scored between ${weakest.score} and ${strongest.score}. The gains available to ${company} are refinements, not repairs.` });
    }
  }

  // 2. Does the stated priority match the evidence?
  const wanted = PRIORITY_TO_OPPORTUNITY[a.priority_problem];
  const priorityLabel = answerLabels("priority_problem", a)[0];
  if (top.length && wanted) {
    if (top[0].id === wanted) {
      takeaways.push({ title: "Your stated priority and your answers point the same way.", body: `You said the one challenge you would solve tomorrow is to ${lower(priorityLabel)}. Your other answers support that: it is also where the evidence in this assessment is strongest. That is a clear place to start.` });
    } else if (top.some((o) => o.id === wanted)) {
      takeaways.push({ title: "Your stated priority is well founded, but it is not the only strong signal.", body: `You said you would first ${lower(priorityLabel)}. Your answers show even stronger evidence for ${lower(top[0].title)}. The two are worth weighing against each other before choosing a first project.` });
    } else {
      takeaways.push({ title: "Your stated priority differs from what your answers suggest.", body: `You said you would first ${lower(priorityLabel)}, but the strongest evidence in your answers is for ${lower(top[0].title)}. Neither is wrong. It is the first thing to talk through in a consultation.` });
    }
  }

  // 3. The most concrete operational fact they gave us
  const paperwork = fieldPaperworkHours(a);
  if (paperwork && top.some((o) => o.id === "field_documentation")) {
    takeaways.push({ title: paperwork.high ? `Field paperwork is taking roughly ${paperwork.low} to ${paperwork.high} hours a week.` : `Field paperwork is taking at least ${paperwork.low} hours a week.`, body: `${paperwork.text} ${paperwork.caveat}` });
  } else if (a.knowledge === "people" && !["1_10"].includes(a.company_size)) {
    takeaways.push({ title: "Key knowledge sits with a small number of people.", body: `You told us employees depend mainly on experienced colleagues for procedures and technical information. In a company with ${answerLabels("company_size", a)[0]} employees, that makes every retirement, resignation or long absence an operational risk, and it slows the training of anyone new.` });
  } else if (["disconnected", "manual_transfers"].includes(a.systems_integration) && ["daily", "weekly"].includes(a.admin_workload)) {
    takeaways.push({ title: "Disconnected systems and manual paperwork are likely the same problem.", body: `You told us that ${FACTS.systems_integration[a.systems_integration]} and that ${FACTS.admin_workload[a.admin_workload]}. When systems do not share information, people re-enter it. Fixing the connection often removes the paperwork.` });
  }

  // 4. Their starting point with AI
  if (a.ai_adoption === "experimenting") {
    takeaways.push({ title: "Your employees are already using AI on their own.", body: "You told us individual employees are experimenting. That shows appetite, but without shared guidance results are uneven and company information can end up in tools nobody has reviewed. A one-page policy on what may and may not be shared is an inexpensive first step." });
  } else if (a.ai_adoption === "none" || a.ai_adoption === "unsure") {
    takeaways.push({ title: "You do not need prior AI experience to act on this report.", body: "You told us the business is not currently using AI. Nothing recommended here assumes that it is, and your index was not lowered because of it. The recommendations are about how work gets done; AI is one of the tools for improving it." });
  }

  // 5. Timeline against barriers
  const barrierIds = a.barriers || [];
  if (a.timeline === "immediately" || a.timeline === "30_90_days") {
    const named = answerLabels("barriers", a).map(lower);
    takeaways.push({ title: "You want to move soon, so the first project should be small.", body: `You would like to begin ${a.timeline === "immediately" ? "immediately" : "within 30 to 90 days"}${named.length ? ` and named ${list(named)} as ${named.length === 1 ? "a barrier" : "barriers"}` : ""}. Both point to the same approach: one contained project with a fixed scope, finished in weeks, before anything larger.` });
  }

  // Research: three findings chosen by what stood out for this company.
  const picks = [];
  const ids = top.map((o) => o.id);
  if (ids.some((id) => ["quoting_followup", "admin_automation", "order_processing", "field_documentation"].includes(id))) picks.push("writing");
  if (ids.some((id) => ["knowledge_capture", "customer_service", "commercial_pipeline"].includes(id))) picks.push("support");
  if (["manufacturing", "oilfield", "equipment", "construction"].includes(industry)) picks.push("jcurve");
  for (const fallback of ["hours", "writing", "support", "jcurve"]) if (picks.length < 3 && !picks.includes(fallback)) picks.push(fallback);
  const research = picks.slice(0, 3).map((k) => RESEARCH[k]);

  const opportunities = top.map((o) => ({
    ...o,
    why: evidenceSentence(o, a),
    inYourIndustry: INDUSTRY_EXAMPLES[o.id]?.[industry] ?? null,
    firstStep: FIRST_STEPS[o.id],
  }));

  const nextSteps = [];
  if (opportunities[0]) nextSteps.push(`This week: ${lower(opportunities[0].firstStep)}`);
  nextSteps.push("Share this report with the people who run sales, operations and administration, and ask whether it matches what they see.");
  if (a.timeline === "exploring") nextSteps.push("You told us you are exploring. There is no need to commit to anything: a preliminary consultation is a conversation, and it is complimentary.");
  else if (a.timeline === "six_months") nextSteps.push("You told us you would start within six months. Use the time to collect the baseline numbers suggested above, so that any project can be measured against them.");
  else nextSteps.push("Reserve a preliminary consultation now, so that scope and price for a first project can be agreed while the priority is fresh.");

  return {
    takeaways: takeaways.slice(0, 5),
    strengths: strengths.map((d) => `${d.label} (${d.score})`),
    research,
    opportunities,
    industry: industryPatterns(industry, ids),
    barriers: barrierIds.map((b) => BARRIER_RESPONSES[b]).filter(Boolean),
    nextSteps,
    paperwork,
  };
}
