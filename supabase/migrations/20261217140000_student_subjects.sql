-- Which subjects each student is enrolled in.
-- Students only see their own subjects and those subjects' approved topics.
-- Parents, mentors and admins still see every subject (screens show each
-- student's own subjects by reading student_subjects).
-- Written only by server code (the admin's People page), like student_links.

create table public.student_subjects (
  student_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, subject_id)
);

create index student_subjects_subject_id_idx on public.student_subjects (subject_id);

-- Until now every student saw every subject: keep that for existing students.
insert into public.student_subjects (student_id, subject_id)
select p.id, s.id from public.profiles p cross join public.subjects s
where p.role = 'student';

-- The subjects the current user may see. SECURITY DEFINER so it can read
-- profiles, subjects and student_subjects without going through their policies.
create or replace function private.visible_subject_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id
  from public.subjects s
  join public.profiles p on p.id = (select auth.uid())
  where p.role <> 'student'
     or exists (
       select 1 from public.student_subjects e
       where e.student_id = p.id and e.subject_id = s.id
     );
$$;

revoke all on function private.visible_subject_ids() from public;
grant execute on function private.visible_subject_ids() to authenticated, service_role;

alter table public.student_subjects enable row level security;

create policy "student_subjects: student, linked adults, admins read"
  on public.student_subjects for select to authenticated
  using ((select private.can_view_student(student_id)));

revoke all on public.student_subjects from anon, authenticated;
grant select on public.student_subjects to authenticated;
grant select, insert, update, delete on public.student_subjects to service_role;

drop policy "subjects: read all" on public.subjects;
create policy "subjects: students read their own, others read all"
  on public.subjects for select to authenticated
  using (id in (select private.visible_subject_ids()));

drop policy "objectives: read approved, or all if mentor" on public.objectives;
create policy "objectives: read approved in visible subjects, or all if mentor"
  on public.objectives for select to authenticated
  using (
    (select private.is_mentor())
    or (status = 'approved' and subject_id in (select private.visible_subject_ids()))
  );
