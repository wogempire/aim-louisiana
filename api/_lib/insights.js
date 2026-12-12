// Turns one organization's answers into roadmap content that is specific to them.
//
// Rules this file keeps:
//   * Every statement about the organization comes from an answer they gave. Nothing is
//     inferred about revenue, savings or outcomes.
//   * The only arithmetic is on ranges the visitor selected, and it is labelled as time
//     currently spent, never as a saving.
//   * Research findings are fixed, sourced summaries of published studies. They are not AIM
//     Louisiana client results and are labelled that way in the roadmap.
//   * Sector applications describe common practice. No organization is named, no result claimed.
import { answerLabels, sectorOf } from "../../assets/assessment/scoring.js";

const list = (items) => items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// ---- what each answer says, in a sentence fragment ("You told us that ...") ----
const FACTS = {
  customer_acquisition: { inconsistent: "new opportunities arrive very inconsistently", referrals: "new people reach you mainly through referrals and word of mouth" },
  sales_operations: { manual: "incoming inquiries and follow-up are managed by hand through email or paper", spreadsheets: "inquiries and follow-up are tracked in spreadsheets and email", software_manual: "you have dedicated software for inquiries but follow-up is still manual" },
  admin_workload: { daily: "your team handles a significant amount of repetitive paperwork every day", weekly: "your team spends several hours each week on repetitive paperwork" },
  workflow_coordination: { memory: "recurring tasks, schedules and handoffs run mostly from memory and conversation", paper: "schedules and handoffs are kept on paper, whiteboards or scattered spreadsheets" },
  field_documentation: { paper: "documentation from the field is submitted on handwritten notes or paper forms", calls_texts: "documentation from the field comes in by phone call, text or email" },
  reporting_delays: { frequently: "incomplete or delayed paperwork frequently affects billing or reporting", sometimes: "incomplete or delayed paperwork sometimes affects billing or reporting" },
  paperwork_time: { over_60: "each person in the field spends more than an hour a day on paperwork", "30_60": "each person in the field spends 30 to 60 minutes a day on paperwork" },
  knowledge: { people: "organizational knowledge depends mainly on a few experienced people", scattered: "information is scattered across documents and folders" },
  systems_integration: { disconnected: "your software systems are mostly disconnected", manual_transfers: "data is moved between your systems by hand" },
};

const PRIORITY_TO_OPPORTUNITY = { more_business: "commercial_pipeline", sales_followup: "quoting_followup", communications: "communications", paperwork: "admin_automation", field_docs: "field_documentation", knowledge: "knowledge_capture", customer_service: "customer_service", reduce_costs: "admin_automation", connect_systems: "systems_integration" };

// ---- what the opportunity looks like in their sector ----
const SECTOR_EXAMPLES = {
  commercial_pipeline: {
    industrial: "For a fabrication, manufacturing or energy service business this usually means knowing which plants, operators and contractors buy the kind of work you do, and reaching their buyers before the bid list is set.",
    business: "For a professional firm this usually means staying in regular, useful contact with past clients and referral sources, and noticing which prospects have gone quiet.",
    faith: "For a church or community organization this usually means a steady presence where people already look, an easy way to plan a first visit, and a personal follow-up after it.",
    healthcare: "For a practice this usually means being easy to find and book, and keeping referring providers informed without extra work for your staff.",
    education: "For a school or training provider this usually means answering prospective students quickly and staying in touch through the weeks between first interest and enrollment.",
    hospitality: "For a restaurant, shop or venue this usually means regular local marketing and bringing past customers back with offers that fit what they bought before.",
  },
  quoting_followup: {
    industrial: "In an industrial business the delay is usually between a request arriving with drawings or a scope attached and an estimator finding time to price it. Requests that sit for days often go to whoever answered first.",
    business: "In a professional firm the first reply to a new inquiry often decides who gets the engagement. Intake that collects the essentials up front lets a partner have an informed first conversation.",
    faith: "In a congregation, visitor cards, prayer and care requests and new-member steps are easy to lose between Sunday and Monday. Each one is a person waiting to hear back.",
    healthcare: "In a practice, new patient calls and appointment requests compete with the patients standing at the desk. Requests that arrive after hours wait until morning.",
    education: "In a school or program, prospective students ask the same questions about dates, costs and requirements. Slow answers during the decision window cost enrollments.",
    hospitality: "For a restaurant or venue, a catering or event inquiry answered tomorrow has often been booked elsewhere today.",
  },
  communications: {
    faith: "In a congregation this is the weekly newsletter, the sermon turned into devotionals and short clips, event and ministry promotion, and the announcements that keep members informed between services.",
    hospitality: "For a local business this is the specials, events and seasonal news that keep you in front of regulars, posted consistently instead of when someone has a free hour.",
    education: "For a school or program this is the regular flow of updates to students, families and the community about deadlines, events and successes.",
    business: "For a professional firm this is the client newsletter, the timely update on a rule change and a steady professional presence, produced without pulling fee-earners off client work.",
    healthcare: "For a practice this is seasonal reminders, service announcements and general wellness information, sent on a schedule and reviewed by your team before it goes out.",
    industrial: "For an industrial business this is project updates, capability announcements and a current presence where buyers and prospective hires look you up.",
  },
  field_documentation: {
    industrial: "In industrial and energy services this is the field ticket or job report: hours, equipment, materials and the customer signature. A ticket that is late or missing a line delays the invoice and invites a dispute.",
    healthcare: "For home and community care this is the visit note and time record, which need to be complete before the day's work can be billed or reviewed.",
    business: "For a firm with people at client sites this is the visit note, time record and follow-up list that the office needs the same day.",
    faith: "For outreach and care teams this is the record of a visit or delivery, so the office knows who was seen and what was promised.",
    education: "For instructors and coordinators working off-site this is attendance, progress notes and placement records.",
    hospitality: "For catering and delivery this is the event sheet, delivery record and any changes agreed on site.",
  },
  workflow_coordination: {
    industrial: "In a shop or field operation this is the job schedule, the handoff from estimating to production, and knowing which job is waiting on what.",
    business: "In a firm this is deadlines, the handoff between staff on a client matter, and recurring tasks that depend on someone remembering.",
    faith: "In a congregation this is the service plan, the volunteer rota, facility bookings and the calendar of ministries and events.",
    healthcare: "In a practice this is the appointment book, staff schedules and the handoffs between front desk, clinical staff and billing.",
    education: "In a school or program this is class schedules, room and instructor assignments, and handoffs between admissions, instruction and student services.",
    hospitality: "In a restaurant, shop or venue this is staff scheduling, orders and bookings, and the shift-to-shift handoff.",
  },
  knowledge_capture: {
    industrial: "In an industrial business this is the setup only one machinist knows, the procedure a senior hand carries in his head, and the reason a past job was priced the way it was.",
    business: "In a firm this is precedents, client history and the judgment of senior people that newer staff need years to absorb.",
    faith: "In a congregation this is how things are done and why: the history, the contacts, the procedures and decades of sermons, records and archives that live with long-serving staff and volunteers.",
    healthcare: "In a practice this is administrative procedure: how each insurer is handled, how each provider likes the schedule built, and what the long-serving office manager knows by heart.",
    education: "In a school or program this is curriculum history, accreditation records, employer relationships and the procedures that veteran staff carry.",
    hospitality: "In a restaurant or shop this is recipes, supplier relationships, regular customers' preferences and the way the best shift lead runs the floor.",
  },
  admin_automation: {
    industrial: "In an industrial office this is typically order entry, job packets, certifications and customer paperwork that are re-typed from email attachments.",
    business: "In a firm this is typically intake forms, engagement paperwork, document requests and data entry between systems.",
    faith: "In a church office this is typically attendance and membership records, facility requests, volunteer paperwork and event registrations.",
    healthcare: "In a practice this is typically intake forms, scheduling changes, referral paperwork and routine correspondence. Clinical records and decisions stay with your clinical systems and staff.",
    education: "In a school or program this is typically applications, registrations, attendance and reporting to funders or agencies.",
    hospitality: "In a restaurant, shop or venue this is typically invoices, supplier orders, schedules and booking confirmations.",
  },
  systems_integration: {
    industrial: "In an industrial business the usual gap is between quoting, the schedule or ERP, and accounting, with the same job keyed into each.",
    business: "In a firm the usual gap is between intake, practice management, document storage and billing.",
    faith: "In a congregation the usual gap is between the membership system, online giving, the website and the mailing list.",
    healthcare: "In a practice the usual gap is between scheduling, the patient portal, phones and billing.",
    education: "In a school or program the usual gap is between admissions, the student information system and the learning platform.",
    hospitality: "In hospitality the usual gap is between point of sale, online ordering or booking, inventory and accounting.",
  },
};

// ---- well-known ways organizations in each sector are applying AI ----
// General descriptions of common practice. No organization is named and no result is claimed.
// `fits` links a pattern to an opportunity area so the most relevant ones are listed first.
const SECTOR_PATTERNS = {
  industrial: { label: "industrial and manufacturing businesses", items: [
    { fits: "quoting_followup", title: "Quoting from drawings and requests", how: "Shops are using AI to read incoming request packages, pull out materials, quantities and scope, and match them against past jobs, so an estimator starts from a draft instead of a blank sheet." },
    { fits: "field_documentation", title: "Field tickets by voice or text", how: "Crews dictate or text the day's hours, equipment and materials. AI turns that into a complete, structured ticket and asks for anything missing before the crew leaves the site." },
    { fits: "knowledge_capture", title: "Procedures on demand", how: "Setup sheets, procedures and hard-won know-how are loaded into an assistant that people on the floor or in the field can ask in plain language." },
    { fits: "admin_automation", title: "Job paperwork and certifications", how: "Certifications, inspection reports and customer documentation packages are assembled automatically from records the business already keeps." },
    { fits: "order_processing", title: "Orders without re-keying", how: "Incoming purchase orders in any format are read, checked and entered into the order system, with exceptions sent to a person." },
  ] },
  business: { label: "business and professional service firms", items: [
    { fits: "quoting_followup", title: "Intelligent client intake", how: "New inquiries are answered at once, the essential facts are collected, and the matter is routed to the right person with a summary ready." },
    { fits: "commercial_pipeline", title: "Lead qualification and follow-up", how: "Prospects are researched, prioritized and followed up on a schedule, so partners spend their time on the conversations most likely to become engagements." },
    { fits: "admin_automation", title: "First drafts and administration", how: "Proposals, routine correspondence, meeting notes and engagement paperwork are drafted from the firm's own templates and past work, then edited by a professional." },
    { fits: "knowledge_capture", title: "Firm knowledge search", how: "Past work, precedents and internal guidance are searchable across the firm in plain language." },
    { fits: "communications", title: "Client communications", how: "Newsletters and timely client updates are prepared from the firm's own expertise and sent on a regular schedule." },
  ] },
  faith: { label: "faith and community organizations", items: [
    { fits: "communications", title: "Weekly member newsletters", how: "Announcements, the calendar and the week's message are turned into a ready-to-review newsletter, sent on the same day every week." },
    { fits: "communications", title: "Sermon-based content and devotionals", how: "A recorded sermon becomes a written summary, discussion questions, daily devotionals and short clips for the week, reviewed by pastoral staff before anything is published." },
    { fits: "quoting_followup", title: "New visitor and member follow-up", how: "First-time visitors receive a warm, prompt welcome, and the right ministry leader is reminded to make personal contact." },
    { fits: "commercial_pipeline", title: "Event and ministry promotion", how: "Each event gets a planned series of announcements across email, social media and the website instead of a last-minute post." },
    { fits: "knowledge_capture", title: "Digital archives and institutional knowledge", how: "Years of sermons, records, histories and procedures are organized and made searchable for staff and volunteers." },
    { fits: "workflow_coordination", title: "Volunteer and service scheduling", how: "Rotas, reminders and last-minute swaps are handled automatically, so coordinators are not chasing confirmations by text." },
  ] },
  healthcare: { label: "healthcare and wellness practices", items: [
    { fits: "quoting_followup", title: "Scheduling and appointment requests", how: "Routine booking, rescheduling and reminder messages are handled at any hour, which shortens phone queues and reduces missed appointments." },
    { fits: "admin_automation", title: "Intake and administrative paperwork", how: "Forms are collected before the visit, checked for missing items and entered into the practice system, without re-typing at the front desk." },
    { fits: "customer_service", title: "Patient communications", how: "Reminders, preparation instructions and answers to routine non-clinical questions are sent promptly, with anything clinical passed to staff." },
    { fits: "knowledge_capture", title: "Office procedure lookup", how: "Administrative procedures and payer requirements are searchable, so newer staff can find the answer a veteran office manager would give." },
    { fits: "workflow_coordination", title: "Staff scheduling and handoffs", how: "Schedules, coverage changes and handoffs between front desk, clinical staff and billing are coordinated with automatic reminders." },
  ] },
  education: { label: "education and workforce organizations", items: [
    { fits: "quoting_followup", title: "Enrollment inquiries", how: "Prospective students get immediate answers about programs, dates and requirements and are guided through each step of applying." },
    { fits: "knowledge_capture", title: "Institutional knowledge", how: "Policies, curriculum materials and procedures are searchable by staff and instructors in plain language." },
    { fits: "admin_automation", title: "Administrative reporting", how: "Attendance, registrations and funder or agency reports are compiled from existing records instead of assembled by hand." },
    { fits: "communications", title: "Student and family communication", how: "Deadlines, events and updates go out on a planned schedule through the channels people actually read." },
    { fits: "commercial_pipeline", title: "AI literacy and workforce programs", how: "Institutions are adding practical AI skills to existing courses and short programs, so learners and local employers gain the same working vocabulary." },
  ] },
  hospitality: { label: "hospitality and local commerce businesses", items: [
    { fits: "quoting_followup", title: "Bookings and inquiries", how: "Reservations, event and catering inquiries and routine questions are answered immediately, including after closing." },
    { fits: "communications", title: "Local marketing", how: "Specials, events and seasonal offers are prepared and posted on a regular schedule across email and social media." },
    { fits: "commercial_pipeline", title: "Bringing customers back", how: "Past customers receive timely, relevant invitations based on what they bought or booked before." },
    { fits: "admin_automation", title: "Back-office paperwork", how: "Supplier invoices, orders and schedules are read and entered without re-typing." },
    { fits: "customer_service", title: "Reviews and feedback", how: "Reviews and messages are monitored and replies drafted for the owner to approve." },
  ] },
  other: { label: "established organizations", items: [
    { fits: "quoting_followup", title: "Inquiry response", how: "Every inquiry is answered promptly, the essentials are collected and it is routed to the right person, whatever the hour." },
    { fits: "admin_automation", title: "Document handling", how: "Incoming documents are read and the details entered into existing systems without re-typing." },
    { fits: "knowledge_capture", title: "Organizational knowledge search", how: "Procedures and know-how are searchable in plain language by anyone who needs them." },
    { fits: "communications", title: "Regular communications", how: "Newsletters and updates are drafted from existing material and sent on a schedule." },
  ] },
};

/** Up to three common applications for this sector, most relevant to this organization first. */
export function sectorPatterns(sector, opportunityIds) {
  const set = SECTOR_PATTERNS[sector] || SECTOR_PATTERNS.other;
  const rank = (item) => { const i = opportunityIds.indexOf(item.fits); return i === -1 ? 99 : i; };
  const items = set.items.map((item, i) => ({ item, i })).sort((x, y) => rank(x.item) - rank(y.item) || x.i - y.i).slice(0, 3)
    .map(({ item }) => ({ title: item.title, how: item.how, matches: opportunityIds.includes(item.fits) }));
  return { label: set.label, items };
}

// ---- a first step that costs nothing and can be done this week ----
const FIRST_STEPS = {
  commercial_pipeline: "List the ten customers, clients or members you would most like more of, and write down what they have in common. That description is the target for everything that follows.",
  quoting_followup: "Pull the last 20 inquiries. For each, note how long the reply took and whether anyone followed up. The pattern will show where requests stall.",
  communications: "List everything you sent out in the last month, who produced it and how long it took. Mark the pieces that slipped or never went out.",
  field_documentation: "Take last month's reports from the field and count how many arrived late, incomplete or needed a call back. That number is your baseline.",
  workflow_coordination: "Write down the five recurring tasks that most often get missed or done late, and who has to remember each one.",
  knowledge_capture: "Name the three people whose absence would hurt most, and for each, the questions others bring to them every week. Those questions are what to capture first.",
  admin_automation: "Ask each person in the office which task they re-type or re-enter most often, and roughly how long it takes each week. Rank the answers.",
  order_processing: "Count the orders received last month and how they arrived (email, PDF, portal, phone). The most common format is where to start.",
  systems_integration: "Sketch which system holds each piece of information about a single customer or job, and mark every point where someone copies it from one to another.",
  customer_service: "Review last month's calls and messages and group them by what was asked. Questions that repeat are the ones to answer faster.",
};

const BARRIER_RESPONSES = {
  cost: "Implementation costs. Start with one process, not an organization-wide program. The preliminary consultation is complimentary and any implementation is scoped and priced separately, so you see the cost before committing to it.",
  expertise: "Lack of technical expertise. None is assumed. A well-chosen first project is run by the people who already do the work, with the technical setup handled for them.",
  where_to_begin: "Uncertainty about where to begin. That is what the priorities in this roadmap are for: begin with the first opportunity listed and the first step shown beside it.",
  employee_adoption: "Adoption by staff or volunteers. Adoption follows usefulness. Choose a first project that removes a task people already dislike, and involve the people who do that task in designing it.",
  security: "Data security and privacy. Decide up front which information may and may not be used with AI tools, and prefer tools that keep your data inside systems you control. Personal, patient, member and financial records deserve particular care, and this should be settled before any project starts.",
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
    relevance: "Why it matters here: newsletters, follow-up messages, proposals, reports and routine paperwork are largely writing tasks of this kind.",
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
    text: `You told us you have ${staffText} people working in the field, each spending ${minsText} a day on paperwork. Over a five-day week that is ${hours} of field time every week.`,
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
  if (opportunity.evidence.includes("barriers") && (answers.barriers || []).includes("software_limits")) facts.push("you named existing software limitations as a barrier");
  if (opportunity.evidence.includes("objectives")) {
    const map = { commercial_pipeline: ["acquire_customers", "new_markets"], customer_service: ["customer_experience"], communications: ["acquire_customers", "customer_experience"] }[opportunity.id] || [];
    const picked = (answers.objectives || []).filter((o) => map.includes(o));
    if (picked.length) facts.push(`it supports your stated objective to ${list(answerLabels("objectives", { ...answers, objectives: picked }).map(lower))}`);
  }
  if (opportunity.id === "order_processing") facts.push("orders and inquiries are also handled by hand");
  if (!facts.length) return null;
  const joined = list(facts.map((f, i) => (i === 0 || f.startsWith("it ") || f.startsWith("you ") ? f : `that ${f}`)));
  return facts[0].startsWith("you ") ? `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.` : `You told us that ${joined}.`;
}

export function buildInsights(result, contact) {
  const a = result.answers;
  const sector = sectorOf(a);
  const company = contact.company;
  const dims = Object.values(result.dimensions).filter((d) => d.score !== null);
  const sorted = [...dims].sort((x, y) => x.score - y.score);
  const strengths = dims.filter((d) => d.score >= 65).sort((x, y) => y.score - x.score);
  const top = result.opportunities;
  const takeaways = [];

  // 1. Where they stand
  if (dims.length >= 2) {
    const weakest = sorted[0], strongest = sorted[sorted.length - 1];
    if (result.overall >= 85) {
      takeaways.push({ title: "Your processes are already working well.", body: `Your dimensions scored between ${weakest.score} and ${strongest.score}. The gains available to ${company} are refinements, not repairs${weakest.score < strongest.score ? `, and ${lower(weakest.label)} is the place to look first` : ""}.` });
    } else if (strongest.score - weakest.score >= 15) {
      takeaways.push({ title: `Your widest gap is ${lower(weakest.label)}.`, body: `It scored ${weakest.score} out of 100, against ${strongest.score} for ${lower(strongest.label)}, your strongest area. The distance between the two is where ${company} has the most room to improve.` });
    } else if (result.overall < 65) {
      takeaways.push({ title: "The opportunity is spread evenly across the organization.", body: `Your dimensions scored between ${weakest.score} and ${strongest.score}. No single area is dragging the rest down, so the order you tackle them in can follow your own priorities.` });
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
  } else if (a.knowledge === "people" && a.company_size !== "1_10") {
    takeaways.push({ title: "Key knowledge sits with a small number of people.", body: `You told us your people depend mainly on a few experienced colleagues for procedures and information. In an organization of ${answerLabels("company_size", a)[0]} people, that makes every retirement, departure or long absence an operational risk, and it slows the training of anyone new.` });
  } else if (["disconnected", "manual_transfers"].includes(a.systems_integration) && ["daily", "weekly"].includes(a.admin_workload)) {
    takeaways.push({ title: "Disconnected systems and manual paperwork are likely the same problem.", body: `You told us that ${FACTS.systems_integration[a.systems_integration]} and that ${FACTS.admin_workload[a.admin_workload]}. When systems do not share information, people re-enter it. Fixing the connection often removes the paperwork.` });
  } else if (["memory", "paper"].includes(a.workflow_coordination)) {
    takeaways.push({ title: "Too much depends on people remembering.", body: `You told us that ${FACTS.workflow_coordination[a.workflow_coordination]}. That works until someone is away or the workload grows. It is usually the least expensive thing to fix.` });
  }

  // 4. Their starting point with AI
  if (a.ai_adoption === "experimenting") {
    takeaways.push({ title: "Your people are already using AI on their own.", body: "You told us individuals are experimenting. That shows appetite, but without shared guidance results are uneven and your organization's information can end up in tools nobody has reviewed. A one-page policy on what may and may not be shared is an inexpensive first step." });
  } else if (a.ai_adoption === "none" || a.ai_adoption === "unsure") {
    takeaways.push({ title: "You do not need prior AI experience to act on this roadmap.", body: "You told us the organization is not currently using AI. Nothing recommended here assumes that it is, and your index was not lowered because of it. The recommendations are about how work gets done; AI is one of the tools for improving it." });
  }

  // 5. Timeline against barriers
  const barrierIds = a.barriers || [];
  if (a.timeline === "immediately" || a.timeline === "30_90_days") {
    const named = answerLabels("barriers", a).map(lower);
    takeaways.push({ title: "You want to move soon, so the first project should be small.", body: `You would like to begin ${a.timeline === "immediately" ? "immediately" : "within 30 to 90 days"}${named.length ? ` and named ${list(named)} as ${named.length === 1 ? "a barrier" : "barriers"}` : ""}. Both point to the same approach: one contained project with a fixed scope, finished in weeks, before anything larger.` });
  }

  // Research: three findings chosen by what stood out for this organization.
  const picks = [];
  const ids = top.map((o) => o.id);
  if (ids.some((id) => ["quoting_followup", "admin_automation", "order_processing", "field_documentation", "communications"].includes(id))) picks.push("writing");
  if (ids.some((id) => ["knowledge_capture", "customer_service", "commercial_pipeline"].includes(id))) picks.push("support");
  if (sector === "industrial") picks.push("jcurve");
  for (const fallback of ["hours", "writing", "support", "jcurve"]) if (picks.length < 3 && !picks.includes(fallback)) picks.push(fallback);
  const research = picks.slice(0, 3).map((k) => RESEARCH[k]);

  const opportunities = top.map((o) => ({
    ...o,
    why: evidenceSentence(o, a),
    inYourSector: SECTOR_EXAMPLES[o.id]?.[sector] ?? null,
    firstStep: FIRST_STEPS[o.id],
  }));

  const nextSteps = [];
  if (opportunities[0]) nextSteps.push(`This week: ${lower(opportunities[0].firstStep)}`);
  nextSteps.push("Share this roadmap with the people who lead outreach, operations and administration, and ask whether it matches what they see.");
  if (a.timeline === "exploring") nextSteps.push("You told us you are exploring. There is no need to commit to anything: a preliminary consultation is a conversation, and it is complimentary.");
  else if (a.timeline === "six_months") nextSteps.push("You told us you would start within six months. Use the time to collect the baseline numbers suggested above, so that any project can be measured against them.");
  else nextSteps.push("Reserve a preliminary consultation now, so that scope and price for a first project can be agreed while the priority is fresh.");

  return {
    takeaways: takeaways.slice(0, 5),
    strengths: strengths.map((d) => `${d.label} (${d.score})`),
    research,
    opportunities,
    sector: sectorPatterns(sector, ids),
    barriers: barrierIds.map((b) => BARRIER_RESPONSES[b]).filter(Boolean),
    nextSteps,
    paperwork,
  };
}
