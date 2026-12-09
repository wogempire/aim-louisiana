// POST /api/event — first-party conversion events (assessment started, report requested, ...).
// Stores the event name, page path and campaign tags only. No personal data, no answers.
import { clientIp, rateLimited, cleanUtm, sameOrigin } from "./_lib/validate.js";
import { saveEvent } from "./_lib/services.js";

const EVENTS = new Set(["assessment_started", "assessment_completed", "report_form_opened", "report_requested", "report_delivery_accepted", "assessment_cta_clicked", "consultation_cta_clicked", "consultation_booking_clicked", "sector_selected"]);

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") { res.setHeader("allow", "POST"); return res.status(405).end(); }
  if (!sameOrigin(req)) return res.status(403).end();
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || !EVENTS.has(body.event)) return res.status(400).end();
  if (rateLimited(`event:${clientIp(req)}`, 120, 60 * 60 * 1000)) return res.status(429).end();
  const sector = typeof body.detail?.sector === "string" && /^[a-z]{3,12}$/.test(body.detail.sector) ? body.detail.sector : null;
  await saveEvent({ event: body.event, path: String(body.path || "").slice(0, 120), utm: cleanUtm(body.utm), sector });
  return res.status(204).end();
}
