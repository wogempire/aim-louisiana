// AIM Louisiana — Business Modernization Report (PDF), generated server-side with pdf-lib.
// The report states only what the visitor answered and what the published scoring method
// derives from it. It contains no savings figures, revenue projections or outcome claims.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { answerLabels } from "../../assets/assessment/scoring.js";

const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const NAVY = hex("#142C43"), GOLD = hex("#C6AB70"), IVORY = hex("#F4F3EE"), SLATE = hex("#343D45"), MUTED = hex("#4F5961"), RULE = hex("#CFCBBF"), WHITE = rgb(1, 1, 1);
const W = 612, H = 792, M = 54;

// Standard PDF fonts cover WinAnsi only; anything else a visitor typed becomes "?".
const safe = (s) => String(s ?? "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[^\x20-\x7E\xA0-\xFF–—•]/g, "?");

export async function buildReportPdf({ contact, result, dateLabel, bookingUrl, siteUrl }) {
  const doc = await PDFDocument.create();
  doc.setTitle("AIM Louisiana — Business Modernization Report");
  doc.setAuthor("AIM Louisiana (AI GET IT NOW)");
  doc.setSubject(`Business Modernization Report for ${safe(contact.company)}`);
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
  const heading = (str) => { need(60); y -= 14; rule(NAVY, 1.5); y -= 6; text(str, { font: serif, size: 20, color: NAVY, leading: 1.2, gap: 10 }); };

  // ---------- Cover ----------
  newPage();
  page.drawRectangle({ x: 0, y: H - 262, width: W, height: 262, color: NAVY });
  page.drawRectangle({ x: 0, y: H - 266, width: W, height: 4, color: GOLD });
  page.drawText("AIM LOUISIANA", { x: M, y: H - 70, size: 10, font: bold, color: GOLD, characterSpacing: 2 });
  page.drawText("ACCELERATE  ·  INNOVATE  ·  MODERNIZE", { x: M, y: H - 86, size: 7.5, font: sans, color: WHITE, characterSpacing: 1.4 });
  page.drawText("Business Modernization", { x: M, y: H - 138, size: 36, font: serif, color: WHITE });
  page.drawText("Report", { x: M, y: H - 176, size: 36, font: serif, color: WHITE });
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
  text("Each dimension is scored from 0 to 100 from the questions that applied to your business. Answers marked not applicable or unsure are excluded rather than counted against you.", { size: 8.5, color: MUTED });

  // ---------- Detail ----------
  newPage();
  const a = result.answers;
  heading("What you told us");
  const row = (name, values) => {
    if (!values.length) return;
    label(name);
    for (const v of values) text(`•  ${v}`, { size: 10.5, gap: 2 });
    y -= 6;
  };
  row("Industry and size", [...answerLabels("industry", a), ...answerLabels("company_size", a).map((s) => `${s} employees`)]);
  row("Business objectives for the next 12 months", answerLabels("objectives", a));
  const challenges = [...answerLabels("priority_problem", a).map((s) => `Priority to solve: ${s}`)];
  if (a.priority_detail) challenges.push(`In your words: "${a.priority_detail}"`);
  row("Identified business challenges", challenges);
  row("Barriers to adopting new technology", answerLabels("barriers", a));
  row("Preferred timeline", answerLabels("timeline", a));

  heading("Top modernization opportunities");
  if (!result.opportunities.length) {
    text("Your answers describe business processes that are already working well, so no specific opportunity areas stood out. A consultation can confirm where further gains are realistic.");
  }
  result.opportunities.forEach((o, i) => {
    need(96);
    y -= 6;
    page.drawText(String(i + 1), { x: M, y: y - 22, size: 26, font: serif, color: GOLD });
    const x = M + 34, width = W - 2 * M - 34;
    text(o.title, { font: serif, size: 14.5, color: NAVY, x, width, leading: 1.25, gap: 4 });
    text(o.summary, { x, width, color: MUTED, size: 10, gap: 4 });
    text(`A practical example: ${o.recommendation}`, { x, width, gap: 10 });
  });

  heading("Recommended implementation priorities");
  if (result.opportunities.length) {
    text("Based on the strength of the evidence in your answers, we would suggest examining these areas in this order:", { gap: 6 });
    result.opportunities.forEach((o, i) => text(`${i + 1}.  ${o.title}`, { font: bold, color: NAVY, gap: 3 }));
    y -= 6;
    text("The right order for your business also depends on cost, staff availability and the systems you already own. Those are confirmed in a consultation, not by this self-assessment.");
  } else {
    text("No single area stood out as a priority. A consultation is the best next step if you would like a second opinion.");
  }

  heading("Suggested next steps");
  text("1.  Share this report with the people who run sales, operations and administration, and check that it matches their experience.", { gap: 4 });
  text("2.  Choose the one opportunity that would matter most in the next 90 days.", { gap: 4 });
  text("3.  Reserve a complimentary preliminary consultation with a Louisiana-based consultant. It runs about 45 to 60 minutes, on-site or virtual, with no purchase obligation.", { gap: 6 });
  const consult = bookingUrl || `${siteUrl}/consultation/`;
  text(`Reserve a consultation: ${consult}`, { font: bold, color: NAVY, gap: 10 });

  heading("Methodology and limitations");
  text(`This report is a preliminary self-assessment developed by AIM Louisiana. It is based only on the answers submitted on ${dateLabel} and has not been independently verified. It is not a government standard, an industry certification or an independently validated benchmark.`, { size: 9.5 });
  text("The overall index is the average of the applicable dimension scores. Each dimension score is the average of the answers given to its questions on a fixed scale. Industry, company size, objectives, barriers, timeline and current use of AI are recorded for context and do not change the index. No AI model is used to calculate scores.", { size: 9.5 });
  text("The opportunities described are examples of what may be possible. They are not promises of savings, revenue or any other result, and this report contains no financial estimates.", { size: 9.5 });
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
