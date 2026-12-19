-- The public landing page: a waitlist for the Mentor tier, and anonymous counts
-- so we can see which wording and which channels bring parents to it.
-- Creates: mentor_waitlist, marketing_counts, count_marketing_event().
-- Security model (CLAUDE.md 6.2):
--   * Only server code (service_role) writes. The page's form goes through a
--     server action that checks everything first.
--   * Only admins can read. Students, parents and mentors get nothing.
--   * anon gets nothing: logged-out visitors never touch the database themselves.
--   * marketing_counts holds totals only. No visitor, device or address is kept.

create table public.mentor_waitlist (
  id            uuid primary key default gen_random_uuid(),
  -- The parent's or carer's email, in lower case. Never a student's.
  email         text not null unique check (char_length(email) between 5 and 200 and email = lower(email)),
  year_level    smallint not null check (year_level between 10 and 12),
  subjects      text[] not null check (cardinality(subjects) between 1 and 5),
  -- Optional answers, chosen from lists (no free text about a child).
  need          text check (char_length(need) <= 40),
  price_band    text check (char_length(price_band) <= 40),
  -- Which wording and channel they came from.
  variant       text not null check (char_length(variant) <= 40),
  source        text not null check (char_length(source) <= 40),
  first_page    text not null check (char_length(first_page) <= 100),
  -- When they agreed to be emailed, and the version of the words they agreed to.
  consent_at    timestamptz not null default now(),
  consent_text  text not null check (char_length(consent_text) <= 40),
  created_at    timestamptz not null default now()
);
create index mentor_waitlist_created_idx on public.mentor_waitlist (created_at desc);

-- visit = the first page of a visit; view = each page once in a visit;
-- form_start = someone began the waitlist form.
create table public.marketing_counts (
  day      date not null,
  page     text not null check (char_length(page) <= 100),
  variant  text not null check (char_length(variant) <= 40),
  source   text not null check (char_length(source) <= 40),
  event    text not null check (event in ('visit', 'view', 'form_start')),
  n        integer not null default 0 check (n >= 0),
  primary key (day, page, variant, source, event)
);

-- Adds one to today's count (Melbourne day), safely when two visitors arrive at once.
create function public.count_marketing_event(p_page text, p_variant text, p_source text, p_event text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.marketing_counts (day, page, variant, source, event, n)
  values ((now() at time zone 'Australia/Melbourne')::date, p_page, p_variant, p_source, p_event, 1)
  on conflict (day, page, variant, source, event)
  do update set n = public.marketing_counts.n + 1;
$$;

alter table public.mentor_waitlist enable row level security;
alter table public.marketing_counts enable row level security;

create policy "mentor_waitlist: admins read"
  on public.mentor_waitlist for select to authenticated
  using ((select private.is_admin()));
create policy "marketing_counts: admins read"
  on public.marketing_counts for select to authenticated
  using ((select private.is_admin()));

revoke all on public.mentor_waitlist, public.marketing_counts from anon, authenticated;
grant select on public.mentor_waitlist, public.marketing_counts to authenticated;
grant select, insert, update, delete on public.mentor_waitlist, public.marketing_counts to service_role;
revoke all on function public.count_marketing_event(text, text, text, text) from public, anon, authenticated;
grant execute on function public.count_marketing_event(text, text, text, text) to service_role;
