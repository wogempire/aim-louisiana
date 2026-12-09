import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/report.js";

const answers = { industry: "industrial", company_size: "26_50", objectives: ["profitability"], customer_acquisition: "referrals", sales_operations: "manual", admin_workload: "daily", workflow_coordination: "paper", field_employees: "none", knowledge: "people", systems_integration: "disconnected", ai_adoption: "none", barriers: ["cost"], priority_problem: "paperwork", priority_detail: "Résumé of “issues” — 日本語 ok?", timeline: "immediately" };
const contact = { fullName: "Test Person", company: "Test Fabrication, LLC", email: "Owner@Example.com", position: "Owner", location: "Lafayette Parish" };
let ipCounter = 0;
function call(body, { method = "POST", headers = {} } = {}) {
  return new Promise((resolve) => {
    const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(d) { resolve({ status: this.statusCode, body: d }); return this; }, end() { resolve({ status: this.statusCode, body: null }); } };
    handler({ method, headers: { host: "aimlouisiana.org", "x-forwarded-for": `10.0.0.${++ipCounter}`, ...headers }, body, socket: {} }, res);
  });
}
const ENV = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "REPORT_FROM_EMAIL", "BOOKING_URL", "SITE_URL"];
const realFetch = globalThis.fetch;
beforeEach(() => { for (const k of ENV) delete process.env[k]; });
afterEach(() => { globalThis.fetch = realFetch; });

test("rejects non-POST, cross-origin, honeypot, too-fast and invalid requests without doing anything", async () => {
  let fetched = 0; globalThis.fetch = async () => { fetched++; throw new Error("should not be called"); };
  process.env.SUPABASE_URL = "https://db.example"; process.env.SUPABASE_SERVICE_ROLE_KEY = "k"; process.env.RESEND_API_KEY = "k"; process.env.REPORT_FROM_EMAIL = "a@b.co";
  assert.equal((await call(null, { method: "GET" })).status, 405);
  assert.equal((await call({ answers, contact, elapsedMs: 9000 }, { headers: { origin: "https://evil.example" } })).status, 403);
  assert.equal((await call({ answers, contact, elapsedMs: 9000, fax: "123" })).status, 400);
  assert.equal((await call({ answers, contact, elapsedMs: 200 })).status, 400);
  const bad = await call({ answers, contact: { ...contact, email: "nope" }, elapsedMs: 9000 });
  assert.equal(bad.status, 422); assert.ok(bad.body.fields.email);
  assert.equal((await call({ answers: { industry: "industrial" }, contact, elapsedMs: 9000 })).status, 422);
  assert.equal(fetched, 0, "no database or email call was made for rejected requests");
});

test("with nothing configured: says so, saves nothing, emails nothing, still returns the PDF", async () => {
  let fetched = 0; globalThis.fetch = async () => { fetched++; return new Response("{}"); };
  const r = await call({ answers, contact, elapsedMs: 9000 });
  assert.equal(r.status, 200);
  assert.equal(r.body.saved, false);
  assert.deepEqual(r.body.database, { configured: false });
  assert.deepEqual(r.body.email, { configured: false, accepted: false });
  assert.equal(fetched, 0);
  const pdf = Buffer.from(r.body.pdfBase64, "base64");
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.match(r.body.filename, /^AIM-Louisiana-Modernization-Roadmap-Test-Fabrication-LLC\.pdf$/);
});

test("configured: recomputes the score server-side, saves, emails, and reports acceptance only when the provider gives an id", async () => {
  process.env.SUPABASE_URL = "https://db.example"; process.env.SUPABASE_SERVICE_ROLE_KEY = "service"; process.env.RESEND_API_KEY = "re_key"; process.env.REPORT_FROM_EMAIL = "AIM <reports@aimlouisiana.org>";
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body), auth: init.headers.authorization });
    if (String(url).includes("/rpc/submit_assessment")) return new Response(JSON.stringify("11111111-1111-1111-1111-111111111111"), { status: 200 });
    if (String(url).includes("/rpc/record_report_delivery")) return new Response("null", { status: 200 });
    if (String(url).includes("api.resend.com")) return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
    throw new Error("unexpected " + url);
  };
  const r = await call({ answers: { ...answers, bogus: "x" }, contact, elapsedMs: 9000, marketingConsent: false, overall: 100, utm: { utm_source: "linkedin", evil: "x" } });
  assert.equal(r.body.saved, true);
  assert.deepEqual(r.body.email, { configured: true, accepted: true });
  const save = calls.find((c) => c.url.includes("submit_assessment")).body.payload;
  assert.equal(save.overall, Math.round((23 + 10 + 35 + 15 + 10) / 5), "score comes from the server, not the request");
  assert.equal(save.contact.email, "owner@example.com");
  assert.equal(save.marketing_consent, false);
  assert.equal(save.answers.bogus, undefined);
  assert.deepEqual(save.utm, { utm_source: "linkedin" });
  assert.ok(save.internal.tags.length && save.internal.consultationPriority);
  assert.ok(!JSON.stringify(save).includes("10.0.0."), "raw IP address is not stored");
  const mail = calls.find((c) => c.url.includes("resend")).body;
  assert.deepEqual(mail.to, ["owner@example.com"]);
  assert.equal(mail.attachments.length, 1);
  assert.ok(!mail.html.includes("QuoteFlow") && !mail.html.includes("Inbox Intelligence"));
  const delivery = calls.find((c) => c.url.includes("record_report_delivery")).body;
  assert.equal(delivery.p_fields.email_accepted, true);
});

test("configured but failing: never claims a save or a delivery that did not happen", async () => {
  process.env.SUPABASE_URL = "https://db.example"; process.env.SUPABASE_SERVICE_ROLE_KEY = "service"; process.env.RESEND_API_KEY = "re_key"; process.env.REPORT_FROM_EMAIL = "a@b.co";
  globalThis.fetch = async (url) => String(url).includes("resend") ? new Response(JSON.stringify({ message: "domain not verified" }), { status: 403 }) : new Response("boom", { status: 500 });
  const r = await call({ answers, contact, elapsedMs: 9000 });
  assert.equal(r.status, 200);
  assert.equal(r.body.saved, false);
  assert.deepEqual(r.body.email, { configured: true, accepted: false });
  assert.ok(r.body.pdfBase64);
});

test("database rate limit is passed through as 429", async () => {
  process.env.SUPABASE_URL = "https://db.example"; process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
  globalThis.fetch = async () => new Response(JSON.stringify({ message: "rate_limited" }), { status: 400 });
  assert.equal((await call({ answers, contact, elapsedMs: 9000 })).status, 429);
});

test("in-memory limit: sixth request from one address in an hour is refused", async () => {
  const headers = { "x-forwarded-for": "203.0.113.9" };
  let last; for (let i = 0; i < 6; i++) last = await call({ answers, contact, elapsedMs: 9000 }, { headers });
  assert.equal(last.status, 429);
});
