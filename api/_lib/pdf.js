// AIM Louisiana — Organizational Modernization Roadmap (PDF), generated server-side with pdf-lib.
// The report states only what the visitor answered and what the published scoring method
// derives from it. It contains no savings figures, revenue projections or outcome claims.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { answerLabels } from "../../assets/assessment/scoring.js";

const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const NAVY = hex("#142C43"), GOLD = hex("#C6AB70"), IVORY = hex("#F4F3EE"), SLATE = hex("#343D45"), MUTED = hex("#4F5961"), RULE = hex("#CFCBBF"), WHITE = rgb(1, 1, 1);
const W = 612, H = 792, M = 54;

// Standard PDF fonts cover WinAnsi only; anything else a visitor typed becomes "?".
const safe = (s) => String(s ?? "").replace(/\u00B7/g, "\u2022").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[^\x20-\x7E\xA0-\xFF–—•]/g, "?");

export async function buildReportPdf({ contact, result, insights, dateLabel, bookingUrl, siteUrl }) {
  const doc = await PDFDocument.create();
  doc.setTitle("AIM Louisiana — Organizational Modernization Roadmap");
  doc.setAuthor("AIM Louisiana (AI GET IT NOW)");
  doc.setSubject(`Organizational Modernization Roadmap for ${safe(contact.company)}`);
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page, y;
  const pages = [];
  const newPage = () => { page = doc.addPage([W, H]); pages.push(page); y = H - M; };
  const need = (h) => { if (y - h < M + 28) newPage(); };
  const wrap = (text, font, size, width) => {
    const lines = [];
    for (const para of safe(text).split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, size) <= width) { line = test; continue; }
        if (line) lines.push(line);
        line = word;
        while (font.widthOfTextAtSize(line, size) > width && line.length > 1) { // very long unbroken strings
          let cut = line.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(line.slice(0, cut), size) > width) cut--;
          lines.push(line.slice(0, cut)); line = line.slice(cut);
        }
      }
      lines.push(line);
    }
    return lines;
  };
  const text = (str, { font = sans, size = 10.5, color = SLATE, x = M, width = W - 2 * M, leading = 1.45, gap = 8 } = {}) => {
    const lines = wrap(str, font, size, width);
    for (const line of lines) { need(size * leading); y -= size * leading; page.drawText(line, { x, y, size, font, color }); }
    y -= gap;
  };
  const label = (str) => { need(34); y -= 12; page.drawText(safe(str).toUpperCase(), { x: M, y, size: 8, font: bold, color: MUTED, characterSpacing: 1.2 }); y -= 10; };
  const rule = (color = RULE, thickness = 0.75) => { page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness, color }); };
  const heading = (str, room = 60) => { need(60 + room); y -= 14; rule(NAVY, 1.5); y -= 6; text(str, { font: serif, size: 20, color: NAVY, leading: 1.2, gap: 10 }); };

  // ---------- Cover ----------
  newPage();
  page.drawRectangle({ x: 0, y: H - 262, width: W, height: 262, color: NAVY });
  page.drawRectangle({ x: 0, y: H - 266, width: W, height: 4, color: GOLD });
  page.drawText("AIM LOUISIANA", { x: M, y: H - 70, size: 10, font: bold, color: GOLD, characterSpacing: 2 });
  page.drawText("ACCELERATE  ·  INNOVATE  ·  MODERNIZE", { x: M, y: H - 86, size: 7.5, font: sans, color: WHITE, characterSpacing: 1.4 });
  page.drawText("Organizational Modernization", { x: M, y: H - 138, size: 36, font: serif, color: WHITE });
  page.drawText("Roadmap", { x: M, y: H - 176, size: 36, font: serif, color: WHITE });
  const company = wrap(contact.company, bold, 14, W - 2 * M).slice(0, 2);
  company.forEach((line, i) => page.drawText(line, { x: M, y: H - 212 - i * 18, size: 14, font: bold, color: WHITE }));
  page.drawText(safe(`Prepared for ${contact.fullName}  ·  ${dateLabel}`).slice(0, 110), { x: M, y: H - 248, size: 9.5, font: sans, color: WHITE });

  y = H - 290;
  label("Overall modernization index");
  if (result.overall === null) {
    text("Not enough information to calculate an overall index", { font: serif, size: 22, color: NAVY, leading: 1.2 });
  } else {
    y -= 64; page.drawText(String(result.overall), { x: M, y, size: 84, font: serif, color: NAVY });
    const nw = serif.widthOfTextAtSize(String(result.overall), 84);
    page.drawText("/ 100", { x: M + nw + 10, y: y + 4, size: 12, font: sans, color: MUTED });
    page.drawText(safe(result.category.label), { x: M + nw + 70, y: y + 30, size: 17, font: serif, color: NAVY });
    y -= 18;
  }
  text(result.interpretation, { size: 11.5, leading: 1.5, gap: 14 });

  label("Modernization dimensions");
  for (const d of Object.values(result.dimensions)) {
    need(30); y -= 8; rule(); y -= 16;
    page.drawText(safe(d.label), { x: M, y, size: 11, font: bold, color: NAVY });
    if (d.score === null) {
      const why = d.reason === "not_applicable" ? "Not applicable" : "Insufficient data";
      page.drawText(why, { x: W - M - sans.widthOfTextAtSize(why, 10), y, size: 10, font: sans, color: MUTED });
    } else {
      const bx = 330, bw = 170;
      page.drawRectangle({ x: bx, y: y + 2, width: bw, height: 5, color: RULE });
      page.drawRectangle({ x: bx, y: y + 2, width: Math.max(2, bw * d.score / 100), height: 5, color: NAVY });
      const v = String(d.score);
      page.drawText(v, { x: W - M - bold.widthOfTextAtSize(v, 12), y: y - 1, size: 12, font: bold, color: NAVY });
    }
    y -= 6;
  }
  y -= 6; rule(); y -= 10;
  text("Each dimension is scored from 0 to 100 from the questions that applied to your organization. Answers marked not applicable or unsure are excluded rather than counted against you.", { size: 8.5, color: MUTED });

  // ---------- Tailored pages ----------
  newPage();
  const a = result.answers;
  const numbered = (n, title, body) => {
    need(70); y -= 4;
    page.drawText(String(n), { x: M, y: y - 20, size: 24, font: serif, color: GOLD });
    const x = M + 32, width = W - 2 * M - 32;
    text(title, { font: serif, size: 13.5, color: NAVY, x, width, leading: 1.25, gap: 3 });
    text(body, { x, width, size: 10.2, gap: 9 });
  };

  heading(`Key takeaways for ${contact.company}`);
  if (insights.takeaways.length) insights.takeaways.forEach((t, i) => numbered(i + 1, t.title, t.body));
  else text("Your answers did not single out specific takeaways. A consultation is the quickest way to add detail.");
  if (insights.strengths.length) { label("What is already working"); text(`Your strongest areas: ${insights.strengths.join(", ")}. These are foundations to build on, not areas to change.`); }

  heading(`How ${insights.sector.label} are using AI`, 110);
  text("Common, established applications in your sector. Those marked with a gold bar relate directly to the opportunities identified for your organization.", { size: 9.5, color: MUTED });
  for (const item of insights.sector.items) {
    const lines = wrap(item.how, sans, 10.2, W - 2 * M - 14).length;
    need(26 + lines * 15);
    const top = y;
    text(item.title, { font: bold, size: 11, color: NAVY, x: M + 14, width: W - 2 * M - 14, gap: 2 });
    text(item.how, { size: 10.2, x: M + 14, width: W - 2 * M - 14, gap: 9 });
    if (item.matches) page.drawRectangle({ x: M, y: y + 9, width: 3, height: top - y - 13, color: GOLD });
  }
  text("General descriptions of common practice, provided for context. They are not AIM Louisiana client results and do not predict results for your organization.", { size: 8.5, color: MUTED });

  heading("What published research shows", 120);
  for (const r of insights.research) {
    need(80);
    text(r.finding, { font: bold, size: 10.5, color: NAVY, gap: 3 });
    text(r.relevance, { size: 10.2, gap: 3 });
    text(`Source: ${r.source}`, { size: 8.5, color: MUTED, gap: 10 });
  }
  text("Independent research summarised by AIM Louisiana. The studies were conducted in other organisations and settings; their results are not AIM Louisiana client results and do not predict yours.", { size: 8.5, color: MUTED });

  heading("Your top modernization opportunities", 210);
  if (!insights.opportunities.length) {
    text("Your answers describe processes that are already working well, so no specific opportunity areas stood out. A consultation can confirm where further gains are realistic.");
  }
  insights.opportunities.forEach((o, i) => {
    need(150);
    y -= 6;
    page.drawText(String(i + 1), { x: M, y: y - 22, size: 26, font: serif, color: GOLD });
    const x = M + 34, width = W - 2 * M - 34;
    text(o.title, { font: serif, size: 14.5, color: NAVY, x, width, leading: 1.25, gap: 5 });
    const part = (name, body) => { if (!body) return; need(44); y -= 12; page.drawText(name.toUpperCase(), { x, y, size: 7.5, font: bold, color: MUTED, characterSpacing: 1 }); y -= 2; text(body, { x, width, size: 10.2, gap: 5 }); };
    part("Why this stood out", o.why || o.summary);
    part("In an organization like yours", o.inYourSector);
    part("What it could look like", o.recommendation);
    part("A first step you can take this week", o.firstStep);
    y -= 8;
  });
  if (insights.paperwork && !insights.takeaways.some((t) => t.body.includes(insights.paperwork.text))) {
    label("Field paperwork, from your answers"); text(`${insights.paperwork.text} ${insights.paperwork.caveat}`);
  }

  if (insights.barriers.length) {
    heading("The barriers you named", 80);
    for (const b of insights.barriers) {
      const cut = b.indexOf(". ");
      need(50);
      text(b.slice(0, cut + 1), { font: bold, size: 10.5, color: NAVY, gap: 2 });
      text(b.slice(cut + 2), { size: 10.2, gap: 8 });
    }
  }

  heading("Recommended priorities and next steps");
  if (insights.opportunities.length) {
    text("Based on the strength of the evidence in your answers, we suggest examining these areas in this order:", { gap: 6 });
    insights.opportunities.forEach((o, i) => text(`${i + 1}.  ${o.title}`, { font: bold, color: NAVY, gap: 3 }));
    y -= 6;
    text("The right order also depends on cost, staff availability and the systems you already own. Those are confirmed in a consultation, not by this self-assessment.", { gap: 10 });
  }
  insights.nextSteps.forEach((step, i) => text(`${i + 1}.  ${step}`, { gap: 4 }));
  y -= 4;
  text("The preliminary consultation runs about 45 to 60 minutes, on-site or virtual, with no purchase obligation.", { gap: 6 });
  const consult = bookingUrl || `${siteUrl}/consultation/`;
  text(`Reserve a consultation: ${consult}`, { font: bold, color: NAVY, gap: 10 });

  heading("What you told us", 90);
  const row = (name, values) => { if (!values.length) return; need(40); label(name); text(values.join("  \u2022  "), { size: 10.2, gap: 4 }); };
  row("Organization type and size", [...answerLabels("industry", a), ...answerLabels("company_size", a).map((v) => `${v} people`)]);
  row("Objectives for the next 12 months", answerLabels("objectives", a));
  row("Priority to solve", answerLabels("priority_problem", a));
  if (a.priority_detail) row("In your words", [`"${a.priority_detail}"`]);
  row("Barriers to adopting new technology", answerLabels("barriers", a));
  row("Current use of AI", answerLabels("ai_adoption", a));
  row("Preferred timeline", answerLabels("timeline", a));

  heading("Methodology and limitations", 120);
  text(`This roadmap is a preliminary self-assessment developed by AIM Louisiana. It is based only on the answers submitted on ${dateLabel} and has not been independently verified. It is not a government standard, an industry certification or an independently validated benchmark.`, { size: 9.5 });
  text("The overall index is the average of the applicable dimension scores. Each dimension score is the average of the answers given to its questions on a fixed scale. Organization type, size, objectives, barriers, timeline and current use of AI are recorded for context and do not change the index. No AI model is used to calculate scores or to write this roadmap: every statement about your organization is drawn from an answer you gave. Scores are not compared with any statewide or industry benchmark.", { size: 9.5 });
  text("The opportunities, sector applications and research findings described are examples of what may be possible. They are not promises of savings, revenue or any other result. The only calculation in this roadmap is of time currently spent, using ranges you selected; it is not a savings estimate.", { size: 9.5 });
  text(`Question set ${result.questionSetVersion}  ·  Scoring method ${result.scoringVersion}`, { size: 8.5, color: MUTED });

  // ---------- Footers ----------
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: M + 6 }, end: { x: W - M, y: M + 6 }, thickness: 0.5, color: RULE });
    p.drawText("AIM Louisiana is an independent, privately operated initiative of AI GET IT NOW. It is not a government program.", { x: M, y: M - 8, size: 7.5, font: sans, color: MUTED });
    const n = `${i + 1} / ${pages.length}`;
    p.drawText(n, { x: W - M - sans.widthOfTextAtSize(n, 7.5), y: M - 8, size: 7.5, font: sans, color: MUTED });
  });
  void IVORY;
  return await doc.save();
}
