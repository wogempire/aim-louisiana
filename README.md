# AIM Louisiana

Website for **aimlouisiana.org**: an independent, privately operated business modernization initiative of AI GET IT NOW. Not a government program.

| Route | What it is |
|---|---|
| `/` | Statewide homepage |
| `/acadiana/` | AIM Acadiana, the first regional initiative |
| `/assessment/` | The Louisiana Business Modernization Index (16 questions, one at a time) |
| `/results/` | Immediate results, plus the optional detailed-report request |
| `/consultation/` | Direct consultation scheduling (no assessment required) |
| `/privacy/` | Privacy notice |
| `/api/report` | Saves a report request, generates the PDF, emails it |
| `/api/event` | First-party conversion events |

`/admin` (Phase 2) is not built yet.

## How it is put together

Plain HTML, CSS and JavaScript with two small serverless functions. No framework.

```
src/pages, src/partials   page sources (shared header, footer, seal, map)
assets/                   stylesheet, scripts, fonts, media
assets/assessment/        questions.js (question bank), scoring.js (scoring), app.js, results.js
api/                      Vercel functions; api/_lib is server-only
supabase/schema.sql       database tables, row level security, write functions
scripts/build.mjs         builds ./public, the only folder that is served
tests/                    scoring and endpoint tests
```

`npm run build` writes `./public`. Vercel runs it on every deploy (`vercel.json`), so `public/` is not committed and nothing outside it is reachable from the web.

## Working locally

```
npm install
npm test          # scoring + endpoint tests
npm run serve     # builds, then http://localhost:8000 with the /api functions running
```

Without environment variables the site still works: results show, the PDF report downloads, and the page states plainly that the request was not saved and not emailed.

## Changing the assessment

Edit `assets/assessment/questions.js`. Each scored option carries a `score` from 0 to 100; `null` means "not applicable / unsure" and is excluded. Questions with no `dimension` are context only.

If you change wording or options, bump `QUESTION_SET_VERSION`. If you change any score or the method, bump `SCORING_VERSION` in `scoring.js`. Both versions are saved with every result so older results stay interpretable. Run `npm test` afterwards.

Scoring rules, in short: a dimension is the mean of its answered questions; the index is the mean of dimensions that have data (at least two); AI adoption, industry, size, objectives, barriers and timeline never change the index.

Internal solution names live only in `api/_lib/internal.js` and the database. Public text describes outcomes.

## Environment variables

See `.env.example`. Set them in Vercel > Project > Settings > Environment Variables.

| Variable | Needed for |
|---|---|
| `SITE_URL` | Links inside reports |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Saving report requests |
| `RESEND_API_KEY`, `REPORT_FROM_EMAIL` | Emailing reports (`REPORT_REPLY_TO` optional) |
| `BOOKING_URL` | Scheduling link printed in reports |
| `IP_HASH_SALT` | Hashing IP addresses for rate limiting |

The public booking button is configured in `assets/config.js` (`bookingUrl`). While it is empty, the site says scheduling is being prepared and shows no booking link.

## Database setup

1. Create a Supabase project.
2. Paste `supabase/schema.sql` into the SQL editor and run it.
3. Copy the project URL and the **service role** key into Vercel. The service role key is server-only.

Public visitors have no access to any table. The website writes through `submit_assessment`, which only the service role can call.

## Before marketing launch

See `README-launch.md`.
