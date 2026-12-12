# AIM Louisiana — launch checklist

Nothing below is done by the code. Each item needs an account, a decision or a real-world test.

## Must be done before any marketing

- [ ] **Scheduling link.** Put the verified HTTPS booking URL in `assets/config.js` and in the `BOOKING_URL` variable, then complete one real booking. Until then the consultation pages show no booking link.
- [ ] **Database.** Create the Supabase project, run `supabase/schema.sql`, add `aim` to the exposed schemas, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Submit a test report request and confirm the rows appear.
- [ ] **Email.** Verify the sending domain in Resend, set `RESEND_API_KEY` and `REPORT_FROM_EMAIL`. Request a report to a real inbox and confirm it arrives with the PDF attached and is not marked as spam.
- [ ] **Privacy notice.** Add the contact email, name the actual scheduling provider, and have the operator review the notice. Remove the "Review before launch" banner.
- [ ] **Imagery.** The hero photograph is a public-domain NASA image of the Michoud Assembly Facility used as a stand-in, and the looping clips are generated footage. Replace with AIM's own Acadiana photography when available. NASA's media guidelines do not allow implying endorsement.
- [ ] **Set `SITE_URL` and `IP_HASH_SALT`** in Vercel.
- [ ] **Domain.** Add aimlouisiana.org in Vercel and follow the DNS records it gives you.

## Standing rules

- No government affiliation, grants, public funding, fabricated testimonials or unsupported claims.
- The AIM Modernization Credit stays described as "in development" with no dollar amounts until real terms are published.
- Do not present additional regions as active.
- The Modernization Index is a preliminary self-assessment. Do not describe it as a standard, certification or validated benchmark.
- Do not add sample data to the production database.

## Not built yet

- `/admin` dashboard, lead management and CSV export (Phase 2). The tables and admin read policies already exist.
- Linking a completed assessment to a booking made in the scheduling tool (needs the scheduling provider's webhook).
- Durable rate limiting when no database is configured (the database enforces 5 report requests per address per hour once connected).
