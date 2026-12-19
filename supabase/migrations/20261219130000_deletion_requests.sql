-- A parent can ask for their child's account to be deleted.
-- Creates: deletion_requests. One row is one open request; taking it back removes the row.
-- Nothing is deleted by asking: an admin deletes the account on the People page, and the
-- request goes with it.
-- Security model (CLAUDE.md 6.2):
--   * A linked parent asks, in their own name, for their own child only, sees the request
--     and can take it back.
--   * Admins see every request, and can close one after talking to the parent.
--   * Students, mentors and anon get nothing. Nobody can change a request.

create table public.deletion_requests (
  student_id    uuid primary key references public.profiles (id) on delete cascade,
  requested_by  uuid not null references public.profiles (id) on delete cascade,
  created_at    timestamptz not null default now()
);
create index deletion_requests_requested_by_idx on public.deletion_requests (requested_by);

alter table public.deletion_requests enable row level security;

-- student_links is read with the parent's own access (their own links only).
create policy "deletion_requests: linked parents and admins read"
  on public.deletion_requests for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.student_links l
      where l.student_id = deletion_requests.student_id
        and l.linked_user_id = (select auth.uid()) and l.relationship = 'parent'
    )
  );
create policy "deletion_requests: linked parents ask"
  on public.deletion_requests for insert to authenticated
  with check (
    requested_by = (select auth.uid())
    and exists (
      select 1 from public.student_links l
      where l.student_id = deletion_requests.student_id
        and l.linked_user_id = (select auth.uid()) and l.relationship = 'parent'
    )
  );
create policy "deletion_requests: linked parents and admins close"
  on public.deletion_requests for delete to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.student_links l
      where l.student_id = deletion_requests.student_id
        and l.linked_user_id = (select auth.uid()) and l.relationship = 'parent'
    )
  );

revoke all on public.deletion_requests from anon, authenticated;
grant select, delete on public.deletion_requests to authenticated;
grant insert (student_id, requested_by) on public.deletion_requests to authenticated;
grant select, insert, delete on public.deletion_requests to service_role;
