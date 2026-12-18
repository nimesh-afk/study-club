-- Students can flag a question they've been shown ("the answer looks wrong"), and a
-- mentor decides. This is about the question's content; app_feedback is about the app,
-- and safety_flags is about a student's wellbeing.
-- Creates: question_flags.
-- Security model (CLAUDE.md 6.2):
--   * A student adds flags as themselves, only for questions in their own quizzes or
--     review deck, and reads only their own.
--   * Linked mentors and admins read them and record the decision (status, reply,
--     resolved_at). Column grants mean they can't change what the student wrote, and a
--     student can't set the decision.
--   * Parents and anon get nothing. Nobody can delete through the API.

create table public.question_flags (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete cascade,
  reason       text not null check (reason in ('answer', 'marking', 'confusing', 'missing', 'off_course', 'other')),
  note         text check (char_length(note) between 1 and 600),
  place        text not null check (place in ('quiz', 'results', 'review')),
  status       text not null default 'open' check (status in ('open', 'fixed', 'no_change')),
  reply        text check (char_length(reply) between 1 and 600),
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz
);

-- One open flag per student per question. They can flag it again after a decision.
create unique index question_flags_one_open_idx
  on public.question_flags (student_id, question_id) where status = 'open';
create index question_flags_student_idx on public.question_flags (student_id, created_at desc);
create index question_flags_question_idx on public.question_flags (question_id);

alter table public.question_flags enable row level security;

create policy "question_flags: student, linked mentors, admins read"
  on public.question_flags for select to authenticated
  using (
    student_id = (select auth.uid())
    or (select private.can_mentor_student(student_id))
  );

-- The lists of quizzes and cards are read with the student's own access (their own rows only).
create policy "question_flags: students flag questions they were shown"
  on public.question_flags for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and (
      exists (
        select 1 from public.cards c
        where c.student_id = question_flags.student_id and c.question_id = question_flags.question_id
      )
      or exists (
        select 1 from public.checkpoint_attempts a
        where a.student_id = question_flags.student_id and question_flags.question_id = any (a.question_ids)
      )
    )
  );

create policy "question_flags: linked mentors and admins decide"
  on public.question_flags for update to authenticated
  using ((select private.can_mentor_student(student_id)))
  with check ((select private.can_mentor_student(student_id)));

revoke all on public.question_flags from anon, authenticated;
grant select on public.question_flags to authenticated;
grant insert (student_id, question_id, reason, note, place) on public.question_flags to authenticated;
grant update (status, reply, resolved_at) on public.question_flags to authenticated;
grant select, insert, update, delete on public.question_flags to service_role;
