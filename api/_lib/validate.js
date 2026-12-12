// Validation and light anti-abuse helpers for the public endpoints.
import { createHash } from "node:crypto";

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

export function validateContact(input) {
  const c = input && typeof input === "object" ? input : {};
  const contact = {
    fullName: clean(c.fullName, 120), company: clean(c.company, 160), email: clean(c.email, 200).toLowerCase(),
    position: clean(c.position, 120), location: clean(c.location, 120), website: clean(c.website, 200), phone: clean(c.phone, 40),
    consultationMethod: ["on_site", "virtual"].includes(c.consultationMethod) ? c.consultationMethod : "",
  };
  const fields = {};
  if (contact.fullName.length < 2) fields.fullName = "Enter your full name.";
  if (contact.company.length < 2) fields.company = "Enter your organization name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email)) fields.email = "Enter a valid business email address.";
  if (contact.position.length < 2) fields.position = "Enter your position.";
  if (contact.location.length < 2) fields.location = "Enter your parish or business location.";
  if (contact.website && !/^(https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(contact.website)) fields.website = "Enter a valid website address or leave it blank.";
  if (contact.phone && !/^[0-9+().\-\s x]{7,40}$/i.test(contact.phone)) fields.phone = "Enter a valid telephone number or leave it blank.";
  return { contact, fields, ok: Object.keys(fields).length === 0 };
}

export function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  return (Array.isArray(fwd) ? fwd[0] : String(fwd || "")).split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
}

export const hashIp = (ip) => createHash("sha256").update(`${process.env.IP_HASH_SALT || "aim"}:${ip}`).digest("hex").slice(0, 32);

// Best-effort limiter for a single warm function instance. The durable limit is enforced
// in the database (see supabase/schema.sql, submit_assessment).
const hits = new Map();
export function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

export function cleanUtm(input) {
  const out = {};
  if (input && typeof input === "object") for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) if (typeof input[k] === "string" && input[k]) out[k] = clean(input[k], 120);
  return out;
}

export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser clients and same-origin navigations may omit it
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
