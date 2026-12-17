-- Feynman step, part 1: the student explains a topic in writing and the AI
-- checks it against the topic's key points (docs/FEYNMAN.md).
-- Creates: explanations. Changes: safety_flags allows one more source.
-- Security model (CLAUDE.md 6.2), the same as checkpoint_attempts:
--   * Server code (service_role) writes it, so "Explained" can be trusted.
--   * The student, their linked mentors and admins can read it. Parents can't
--     (they see the topic's stage instead).
--   * anon gets nothing.

create table public.explanations (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.profiles (id) on delete cascade,
  objective_id     uuid not null references public.objectives (id) on delete cascade,
  -- What the student wrote, and the AI's comments on it (which can quote it).
  -- Both are emptied 30 days after they were written.
  body             text check (char_length(body) between 1 and 6000),
  feedback         jsonb,
  -- Kept: [{"point": "...", "covered": "yes" | "partly" | "no"}].
  -- Null if the AI declined to check it.
  key_points       jsonb,
  passed           boolean not null default false,
  created_at       timestamptz not null default now(),
  text_deleted_at  timestamptz,
  check (text_deleted_at is null or (body is null and feedback is null))
);

create index explanations_student_idx
  on public.explanations (student_id, objective_id, created_at desc);
create index explanations_old_text_idx
  on public.explanations (created_at) where text_deleted_at is null;

alter table public.explanations enable row level security;

create policy "explanations: student, linked mentors, admins read"
  on public.explanations for select to authenticated
  using (
    student_id = (select auth.uid())
    or (select private.can_mentor_student(student_id))
  );

revoke all on public.explanations from anon, authenticated;
grant select on public.explanations to authenticated;
grant select, insert, update, delete on public.explanations to service_role;

-- Distress in an explanation raises a flag like one in a quiz.
alter table public.safety_flags drop constraint safety_flags_source_check;
alter table public.safety_flags add constraint safety_flags_source_check
  check (source in ('checkpoint', 'notes', 'review', 'explain'));
