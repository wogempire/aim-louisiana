// POST /api/report — a visitor asks for their detailed modernization report.
// Scores are recomputed here from the submitted answers; nothing the browser calculated is trusted.
// The response says exactly what happened: saved or not, emailed or not. It never claims
// a delivery that the email provider did not accept.
import { scoreAssessment, isComplete, sectorLabel, answerLabels } from "../assets/assessment/scoring.js";
import { internalIndicators } from "./_lib/internal.js";
import { validateContact, clientIp, hashIp, rateLimited, cleanUtm, sameOrigin } from "./_lib/validate.js";
import { saveSubmission, recordReportDelivery, sendReportEmail, sendLeadNotification, databaseConfigured, emailConfigured } from "./_lib/services.js";
import { buildReportPdf } from "./_lib/pdf.js";
import { buildInsights } from "./_lib/insights.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") { res.setHeader("allow", "POST"); return res.status(405).json({ message: "Method not allowed." }); }
  if (!sameOrigin(req)) return res.status(403).json({ message: "This request was not accepted." });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== "object") return res.status(400).json({ message: "The request could not be read." });
  if (JSON.stringify(body).length > 20000) return res.status(413).json({ message: "The request is too large." });

  const ip = clientIp(req);
  if (rateLimited(`report:${ip}`, 5, 60 * 60 * 1000)) return res.status(429).json({ message: "Too many report requests from this connection. Please try again later." });

  // Anti-spam: a hidden field people never fill in, and a minimum time on the form.
  // Bots get a plain rejection; nothing is saved, generated or sent.
  if (body.fax || !(Number(body.elapsedMs) > 1500)) return res.status(400).json({ message: "We could not process this request. Nothing was saved or sent." });

  const { contact, fields, ok } = validateContact(body.contact);
  if (!ok) return res.status(422).json({ message: "Please check the highlighted fields.", fields });

  const result = scoreAssessment(body.answers);
  if (!isComplete(result.answers)) return res.status(422).json({ message: "The assessment is incomplete. Please finish it before requesting a report." });

  const internal = internalIndicators(result.answers);
  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Chicago" });
  const siteUrl = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, "");
  const bookingUrl = /^https:\/\//.test(process.env.BOOKING_URL || "") ? process.env.BOOKING_URL : "";

  // 1. Save (only if a database is configured).
  const save = await saveSubmission({
    contact, marketing_consent: body.marketingConsent === true,
    consent_text: "Optional: I would also like occasional email from AIM Louisiana about modernization. This is not required to receive my roadmap.",
    answers: result.answers, question_set_version: result.questionSetVersion, scoring_version: result.scoringVersion,
    overall: result.overall, category: result.category?.id ?? null,
    dimensions: Object.fromEntries(Object.values(result.dimensions).map((d) => [d.id, { score: d.score, answered: d.answered, reason: d.reason }])),
    public_opportunities: result.opportunities.map((o) => o.id),
    internal, utm: cleanUtm(body.utm), ip_hash: hashIp(ip), user_agent: String(req.headers["user-agent"] || "").slice(0, 300),
  });
  if (save.rateLimited) return res.status(429).json({ message: "Too many report requests from this connection. Please try again later." });

  // 2. Generate the PDF.
  let pdfBase64 = null;
  try { pdfBase64 = Buffer.from(await buildReportPdf({ contact, result, insights: buildInsights(result, contact), dateLabel, bookingUrl, siteUrl })).toString("base64"); }
  catch (err) { console.error("report pdf failed", err?.message); }
  const filename = `AIM-Louisiana-Modernization-Roadmap-${contact.company.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "Roadmap"}.pdf`;

  // 3. Email it (only if an email provider is configured and the PDF exists).
  let email = { configured: emailConfigured(), accepted: false };
  if (pdfBase64 && email.configured) email = await sendReportEmail({ to: contact.email, name: contact.fullName, company: contact.company, pdfBase64, filename, bookingUrl, siteUrl });

  // 4. Tell the operator about the new request (only if a notification address is configured).
  await sendLeadNotification({ contact, result, internal, sectorName: sectorLabel(result.sector), timeline: [].concat(answerLabels("timeline", result.answers) || []).join(", "), saved: save.saved === true, pdfBase64, filename });

  if (save.saved) await recordReportDelivery(save.sessionId, { pdf_generated: Boolean(pdfBase64), email_accepted: email.accepted === true, email_provider_id: email.providerId ?? null, email_error: email.error ?? null });

  return res.status(200).json({
    saved: save.saved === true,
    database: { configured: databaseConfigured() },
    email: { configured: email.configured, accepted: email.accepted === true },
    reportGenerated: Boolean(pdfBase64),
    pdfBase64, filename,
  });
}
