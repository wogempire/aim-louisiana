// Thin clients for Supabase (database) and Resend (email). Both are optional at runtime:
// when the environment is not configured they report that plainly instead of pretending.

export const databaseConfigured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
// All AIM tables and functions live in the `aim` schema (see supabase/schema.sql).
const DB_SCHEMA = "aim";
export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.REPORT_FROM_EMAIL);

async function supabaseRpc(fn, args) {
  const res = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, "content-type": "application/json", "content-profile": DB_SCHEMA },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch {}
  return { ok: res.ok, status: res.status, data, text };
}

/** Saves one report request atomically. Returns { saved, sessionId, rateLimited, error }. */
export async function saveSubmission(payload) {
  if (!databaseConfigured()) return { configured: false, saved: false };
  try {
    const r = await supabaseRpc("submit_assessment", { payload });
    if (r.ok) return { configured: true, saved: true, sessionId: typeof r.data === "string" ? r.data : r.data?.session_id ?? null };
    const rateLimited = /rate_limited/.test(r.text);
    console.error("supabase submit_assessment failed", r.status, r.text.slice(0, 300));
    return { configured: true, saved: false, rateLimited, error: `database responded ${r.status}` };
  } catch (err) {
    console.error("supabase submit_assessment error", err?.message);
    return { configured: true, saved: false, error: "database unreachable" };
  }
}

export async function recordReportDelivery(sessionId, fields) {
  if (!databaseConfigured() || !sessionId) return;
  try { await supabaseRpc("record_report_delivery", { p_session_id: sessionId, p_fields: fields }); } catch (err) { console.error("record_report_delivery error", err?.message); }
}

export async function saveEvent(event) {
  if (!databaseConfigured()) return { configured: false, saved: false };
  try {
    const res = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/analytics_events`, {
      method: "POST",
      headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, "content-type": "application/json", "content-profile": DB_SCHEMA, prefer: "return=minimal" },
      body: JSON.stringify(event), signal: AbortSignal.timeout(4000),
    });
    return { configured: true, saved: res.ok };
  } catch { return { configured: true, saved: false }; }
}

/** Sends the report. `accepted` is true only when the provider returned a message id. */
export async function sendReportEmail({ to, name, company, pdfBase64, filename, bookingUrl, siteUrl }) {
  if (!emailConfigured()) return { configured: false, accepted: false };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const consult = bookingUrl || `${siteUrl}/consultation/`;
  const html = `<div style="font-family:Georgia,serif;color:#142C43;max-width:560px">
<p style="font-family:Arial,sans-serif;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#4F5961">AIM Louisiana</p>
<h1 style="font-size:26px;line-height:1.2">Your Organizational Modernization Roadmap</h1>
<p style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6">${esc(name)}, your roadmap for ${esc(company)} is attached as a PDF.</p>
<p style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6">If you would like to talk it through, a Louisiana-based consultant can meet with you on-site or virtually. The preliminary consultation is complimentary and carries no purchase obligation.</p>
<p style="font-family:Arial,sans-serif;font-size:16px"><a href="${esc(consult)}" style="color:#142C43;font-weight:bold">Reserve a complimentary consultation</a></p>
<hr style="border:0;border-top:1px solid #D9D6CC;margin:28px 0">
<p style="font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:#4F5961">You are receiving this because you requested a roadmap at aimlouisiana.org. AIM Louisiana, an initiative of AI GET IT NOW.</p></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.REPORT_FROM_EMAIL, to: [to], reply_to: process.env.REPORT_REPLY_TO || undefined, subject: "Your AIM Louisiana Organizational Modernization Roadmap", html, attachments: [{ filename, content: pdfBase64 }] }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.id) return { configured: true, accepted: true, providerId: data.id };
    console.error("resend rejected", res.status, JSON.stringify(data).slice(0, 300));
    return { configured: true, accepted: false, error: `email provider responded ${res.status}` };
  } catch (err) {
    console.error("resend error", err?.message);
    return { configured: true, accepted: false, error: "email provider unreachable" };
  }
}

/**
 * Tells the operator a new roadmap request came in. Sent to LEAD_NOTIFY_EMAIL (comma-separated
 * addresses allowed). Never blocks or changes what the visitor sees.
 */
export const leadNotifyConfigured = () => Boolean(emailConfigured() && process.env.LEAD_NOTIFY_EMAIL);
export async function sendLeadNotification({ contact, result, internal, sectorName, timeline, saved, pdfBase64, filename }) {
  if (!leadNotifyConfigured()) return { configured: false, accepted: false };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const to = process.env.LEAD_NOTIFY_EMAIL.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 5);
  const rows = [
    ["Name", contact.fullName], ["Organization", contact.company], ["Position", contact.position], ["Email", contact.email],
    ["Phone", contact.phone || "Not given"], ["Location", contact.location], ["Website", contact.website || "Not given"],
    ["Sector", sectorName], ["Index", result.overall == null ? "Not enough answers" : `${result.overall} / 100 (${result.category?.label ?? ""})`],
    ["Top opportunities", result.opportunities.map((o) => o.title).join("; ") || "None identified"],
    ["Timeline", timeline || "Not given"], ["Consultation preference", contact.consultationMethod === "on_site" ? "On-site" : contact.consultationMethod === "virtual" ? "Virtual" : "Not given"],
    ["Lead priority", internal?.consultationPriority ?? ""], ["Saved to database", saved ? "Yes" : "NO - not saved"],
  ];
  const html = `<div style="font-family:Arial,sans-serif;color:#142C43;max-width:560px"><h1 style="font-size:20px">New AIM Louisiana roadmap request</h1><table style="border-collapse:collapse;font-size:15px;line-height:1.5">${rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#4F5961;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0"><strong>${esc(v)}</strong></td></tr>`).join("")}</table></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.REPORT_FROM_EMAIL, to, reply_to: contact.email, subject: `New lead: ${contact.company} (${contact.fullName})`.slice(0, 150), html, attachments: pdfBase64 ? [{ filename, content: pdfBase64 }] : undefined }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.id) return { configured: true, accepted: true };
    console.error("lead notification rejected", res.status, JSON.stringify(data).slice(0, 300));
    return { configured: true, accepted: false };
  } catch (err) { console.error("lead notification error", err?.message); return { configured: true, accepted: false }; }
}
