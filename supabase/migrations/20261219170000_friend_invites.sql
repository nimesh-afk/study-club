-- Students invite friends with their own link; an admin says yes before anyone gets in
-- (Nimesh, 19 December 2026).
-- Creates: invite_links (one code for each student) and join_requests (friends waiting).
-- Security model (CLAUDE.md 6.2):
--   * Only server code (service_role) writes. The public form goes through a server
--     action that checks everything first, so logged-out visitors (anon) get nothing.
--   * A student can read only their own link. Requests are for admins only: not the
--     friend who sent the link, not mentors or parents.
--   * A request is deleted as soon as it's approved or declined, or after 30 days.

create table public.invite_links (
  student_id  uuid primary key references public.profiles (id) on delete cascade,
  code        text not null unique check (code ~ '^[a-z2-9]{12}$'),
  created_at  timestamptz not null default now()
);

create table public.join_requests (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique check (char_length(email) between 5 and 200 and email = lower(email)),
  display_name  text not null check (char_length(btrim(display_name)) between 1 and 60),
  year_level    smallint not null check (year_level between 10 and 12),
  subjects      text[] not null check (cardinality(subjects) between 1 and 5),
  -- The student whose link it was.
  invited_by    uuid not null references public.profiles (id) on delete cascade,
  -- When they said they're 16 or over and agreed to us keeping this to answer them.
  agreed_at     timestamptz not null default now(),
  created_at    timestamptz not null default now()
);
create index join_requests_invited_by_idx on public.join_requests (invited_by);

alter table public.invite_links enable row level security;
alter table public.join_requests enable row level security;

create policy "invite_links: own or admin"
  on public.invite_links for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));
create policy "join_requests: admins read"
  on public.join_requests for select to authenticated
  using ((select private.is_admin()));

revoke all on public.invite_links, public.join_requests from anon, authenticated;
grant select on public.invite_links, public.join_requests to authenticated;
grant select, insert, update, delete on public.invite_links, public.join_requests to service_role;
