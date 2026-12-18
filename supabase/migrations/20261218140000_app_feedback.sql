-- Suggestions about the app itself (features, pages, how things flow), not
-- about questions or answers. Anyone signed in can send one; an admin answers
-- it and the sender sees the answer.
-- Creates: app_feedback.
-- Security model (CLAUDE.md 6.2):
--   * People add their own rows and read only their own.
--   * Admins read all rows and set the answer (status, reply, answered_at).
--   * Mentors and parents can't read a student's suggestions.
--   * Column grants mean a sender can't set the answer, and an admin can't
--     change what someone wrote. Nobody can delete through the API.
--   * anon gets nothing.

create table public.app_feedback (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  area         text not null check (char_length(area) between 1 and 40),
  body         text not null check (char_length(body) between 1 and 1500),
  status       text not null default 'new' check (status in ('new', 'planned', 'done', 'not_now')),
  reply        text check (char_length(reply) between 1 and 1000),
  created_at   timestamptz not null default now(),
  answered_at  timestamptz
);

create index app_feedback_user_idx on public.app_feedback (user_id, created_at desc);
create index app_feedback_status_idx on public.app_feedback (status, created_at desc);

alter table public.app_feedback enable row level security;

create policy "app_feedback: sender and admins read"
  on public.app_feedback for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy "app_feedback: people add their own"
  on public.app_feedback for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "app_feedback: admins answer"
  on public.app_feedback for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on public.app_feedback from anon, authenticated;
grant select on public.app_feedback to authenticated;
grant insert (user_id, area, body) on public.app_feedback to authenticated;
grant update (status, reply, answered_at) on public.app_feedback to authenticated;
grant select, insert, update, delete on public.app_feedback to service_role;
