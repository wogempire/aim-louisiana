-- AIM Louisiana — database schema for Supabase (Postgres).
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- Everything lives in its own schema, `aim`, so it can share a Supabase project with other
-- products without touching their tables. After running this, add `aim` to the project's
-- exposed schemas (Project Settings > Data API > Exposed schemas).
--
-- Security model
--   * Row level security is ON for every table.
--   * Public visitors (the `anon` role) have NO policies: they cannot read or write any table.
--   * The website writes through two functions that only the server-side service role may call.
--   * Signed-in users listed in `admin_users` may read records (for the Phase 2 dashboard).


create schema if not exists aim;
set search_path to aim;

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website text,
  location text,
  industry text,
  employee_band text,
  created_at timestamptz not null default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  full_name text not null,
  email text not null,
  position text,
  phone text,
  preferred_consultation_method text check (preferred_consultation_method in ('on_site','virtual')),
  created_at timestamptz not null default now()
);
create unique index if not exists contacts_email_key on contacts (lower(email));

create table if not exists scoring_versions (
  id uuid primary key default gen_random_uuid(),
  question_set_version text not null,
  scoring_version text not null,
  notes text,
  created_at timestamptz not null default now(),
  unique (question_set_version, scoring_version)
);

create table if not exists assessment_sessions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references contacts(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  scoring_version_id uuid references scoring_versions(id),
  submitted_at timestamptz not null default now(),
  implementation_timeline text,
  free_text text,
  utm jsonb not null default '{}'::jsonb,
  ip_hash text,
  user_agent text,
  -- internal opportunity indicators (never shown publicly)
  pain_severity int,
  urgency int,
  priority_score int,
  lead_priority text check (lead_priority in ('high','medium','standard')),
  lead_status text not null default 'new' check (lead_status in ('new','contacted','consultation_booked','qualified','not_a_fit','closed'))
);
create index if not exists assessment_sessions_submitted_idx on assessment_sessions (submitted_at desc);
create index if not exists assessment_sessions_ip_idx on assessment_sessions (ip_hash, submitted_at desc);

create table if not exists assessment_responses (
  id bigint generated always as identity primary key,
  session_id uuid not null references assessment_sessions(id) on delete cascade,
  question_id text not null,
  answer jsonb not null,
  unique (session_id, question_id)
);

create table if not exists modernization_scores (
  session_id uuid primary key references assessment_sessions(id) on delete cascade,
  overall int check (overall between 0 and 100),
  category text,
  dimensions jsonb not null,
  public_opportunities jsonb not null default '[]'::jsonb
);

create table if not exists opportunity_tags (
  id bigint generated always as identity primary key,
  session_id uuid not null references assessment_sessions(id) on delete cascade,
  opportunity text not null,
  solution_category text,
  weight int not null default 0,
  evidence jsonb not null default '[]'::jsonb
);
create index if not exists opportunity_tags_session_idx on opportunity_tags (session_id);

create table if not exists report_records (
  id bigint generated always as identity primary key,
  session_id uuid not null references assessment_sessions(id) on delete cascade,
  pdf_generated boolean not null default false,
  email_accepted boolean not null default false,
  email_provider_id text,
  email_error text,
  created_at timestamptz not null default now()
);

create table if not exists consultation_requests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references assessment_sessions(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  method text check (method in ('on_site','virtual')),
  status text not null default 'requested',
  created_at timestamptz not null default now()
);

create table if not exists marketing_consents (
  id bigint generated always as identity primary key,
  contact_id uuid not null references contacts(id) on delete cascade,
  consented boolean not null,
  consent_text text not null,
  source text not null default 'report_request',
  created_at timestamptz not null default now()
);

create table if not exists admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists admin_activity (
  id bigint generated always as identity primary key,
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_table text,
  target_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists analytics_events (
  id bigint generated always as identity primary key,
  event text not null,
  path text,
  sector text,
  utm jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table analytics_events add column if not exists sector text;
create index if not exists analytics_events_created_idx on analytics_events (created_at desc);

-- ---------------------------------------------------------------- row level security
alter table companies enable row level security;
alter table contacts enable row level security;
alter table scoring_versions enable row level security;
alter table assessment_sessions enable row level security;
alter table assessment_responses enable row level security;
alter table modernization_scores enable row level security;
alter table opportunity_tags enable row level security;
alter table report_records enable row level security;
alter table consultation_requests enable row level security;
alter table marketing_consents enable row level security;
alter table admin_users enable row level security;
alter table admin_activity enable row level security;
alter table analytics_events enable row level security;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = aim as $$
  select exists (select 1 from admin_users a where a.user_id = auth.uid());
$$;
revoke all on function is_admin() from public;
grant execute on function is_admin() to authenticated;

-- Admins may read everything. Nobody else has any policy, so nobody else can read or write.
do $$
declare t text;
begin
  foreach t in array array['companies','contacts','scoring_versions','assessment_sessions','assessment_responses','modernization_scores','opportunity_tags','report_records','consultation_requests','marketing_consents','admin_users','admin_activity','analytics_events']
  loop
    execute format('drop policy if exists admin_read on %I', t);
    execute format('create policy admin_read on %I for select to authenticated using (is_admin())', t);
  end loop;
end $$;

-- Admins may update follow-up status only (column-level grant plus policy).
drop policy if exists admin_update_status on assessment_sessions;
create policy admin_update_status on assessment_sessions for update to authenticated using (is_admin()) with check (is_admin());
revoke update on assessment_sessions from authenticated;
grant update (lead_status, lead_priority) on assessment_sessions to authenticated;

-- Access to the schema itself. Nothing is granted to `anon`.
revoke all on schema aim from public, anon;
revoke all on all tables in schema aim from public, anon;
grant usage on schema aim to service_role, authenticated;
grant all on all tables in schema aim to service_role;
grant select on all tables in schema aim to authenticated;

-- ---------------------------------------------------------------- write path (service role only)
-- Saves one report request in a single transaction and returns the session id.
create or replace function submit_assessment(payload jsonb) returns uuid
language plpgsql security definer set search_path = aim as $$
declare
  c jsonb := payload->'contact';
  v_company uuid; v_contact uuid; v_version uuid; v_session uuid;
  q record; tag jsonb;
begin
  if coalesce(c->>'email','') = '' or coalesce(c->>'company','') = '' then
    raise exception 'invalid_payload';
  end if;

  -- Durable rate limit: at most 5 report requests per hashed IP per hour.
  if payload->>'ip_hash' is not null and (
    select count(*) from assessment_sessions s where s.ip_hash = payload->>'ip_hash' and s.submitted_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'rate_limited';
  end if;

  insert into scoring_versions (question_set_version, scoring_version)
  values (payload->>'question_set_version', payload->>'scoring_version')
  on conflict (question_set_version, scoring_version) do update set scoring_version = excluded.scoring_version
  returning id into v_version;

  select ct.id, ct.company_id into v_contact, v_company from contacts ct where lower(ct.email) = lower(c->>'email');

  if v_company is null then
    insert into companies (name, website, location, industry, employee_band)
    values (c->>'company', nullif(c->>'website',''), c->>'location', payload->'answers'->>'industry', payload->'answers'->>'company_size')
    returning id into v_company;
  else
    update companies set name = c->>'company', website = coalesce(nullif(c->>'website',''), website), location = c->>'location',
      industry = payload->'answers'->>'industry', employee_band = payload->'answers'->>'company_size' where id = v_company;
  end if;

  if v_contact is null then
    insert into contacts (company_id, full_name, email, position, phone, preferred_consultation_method)
    values (v_company, c->>'fullName', lower(c->>'email'), c->>'position', nullif(c->>'phone',''), nullif(c->>'consultationMethod',''))
    returning id into v_contact;
  else
    update contacts set company_id = v_company, full_name = c->>'fullName', position = c->>'position',
      phone = coalesce(nullif(c->>'phone',''), phone), preferred_consultation_method = coalesce(nullif(c->>'consultationMethod',''), preferred_consultation_method)
    where id = v_contact;
  end if;

  insert into assessment_sessions (contact_id, company_id, scoring_version_id, implementation_timeline, free_text, utm, ip_hash, user_agent,
    pain_severity, urgency, priority_score, lead_priority)
  values (v_contact, v_company, v_version, payload->'answers'->>'timeline', payload->'answers'->>'priority_detail',
    coalesce(payload->'utm','{}'::jsonb), payload->>'ip_hash', payload->>'user_agent',
    (payload->'internal'->>'painSeverity')::int, (payload->'internal'->>'urgency')::int, (payload->'internal'->>'priorityScore')::int,
    payload->'internal'->>'consultationPriority')
  returning id into v_session;

  for q in select key, value from jsonb_each(payload->'answers') loop
    insert into assessment_responses (session_id, question_id, answer) values (v_session, q.key, q.value);
  end loop;

  insert into modernization_scores (session_id, overall, category, dimensions, public_opportunities)
  values (v_session, (payload->>'overall')::int, payload->>'category', payload->'dimensions', coalesce(payload->'public_opportunities','[]'::jsonb));

  for tag in select * from jsonb_array_elements(coalesce(payload->'internal'->'tags','[]'::jsonb)) loop
    insert into opportunity_tags (session_id, opportunity, solution_category, weight, evidence)
    values (v_session, tag->>'opportunity', tag->>'solutionCategory', coalesce((tag->>'weight')::int,0), coalesce(tag->'evidence','[]'::jsonb));
  end loop;

  -- Every report request records the visitor's marketing choice, including "no".
  insert into marketing_consents (contact_id, consented, consent_text)
  values (v_contact, coalesce((payload->>'marketing_consent')::boolean, false), coalesce(payload->>'consent_text',''));

  return v_session;
end $$;

create or replace function record_report_delivery(p_session_id uuid, p_fields jsonb) returns void
language sql security definer set search_path = aim as $$
  insert into report_records (session_id, pdf_generated, email_accepted, email_provider_id, email_error)
  values (p_session_id, coalesce((p_fields->>'pdf_generated')::boolean,false), coalesce((p_fields->>'email_accepted')::boolean,false),
          p_fields->>'email_provider_id', p_fields->>'email_error');
$$;

revoke all on function submit_assessment(jsonb) from public, anon, authenticated;
revoke all on function record_report_delivery(uuid, jsonb) from public, anon, authenticated;
grant execute on function submit_assessment(jsonb) to service_role;
grant execute on function record_report_delivery(uuid, jsonb) to service_role;

-- To make someone an administrator (after they have signed up through Supabase Auth):
--   insert into admin_users (user_id) select id from auth.users where email = 'you@example.com';

reset search_path;
