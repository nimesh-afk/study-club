-- M4 step 3: daily review with spaced repetition (CLAUDE.md 1 "Daily review", "Spaced repetition").
-- Creates: cards (one per student per question, with its FSRS schedule) and
-- review_logs (one row per answer, kept so FSRS can be tuned later).
-- Security model (CLAUDE.md 6.2):
--   * The schedule decides when a topic becomes "Secure", so it must be
--     trustworthy. Server code writes both tables (service_role) after checking
--     the student; nobody writes them through the API. (Same pattern as
--     topic_progress and checkpoint_attempts.)
--   * The student, their linked mentors and parents, and admins can read them.
--     Neither table holds the student's typed answers, only whether they were
--     right and how they rated themselves, so parents can see activity.
--   * anon gets nothing.

create table public.cards (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.profiles (id) on delete cascade,
  question_id     uuid not null references public.questions (id) on delete cascade,
  -- The question's topic, copied here so "Secure" can be worked out per topic.
  objective_id    uuid not null references public.objectives (id) on delete cascade,
  -- FSRS fields (ts-fsrs Card). state: 0 new, 1 learning, 2 review, 3 relearning.
  due             timestamptz not null default now(),
  stability       double precision not null default 0,
  difficulty      double precision not null default 0,
  elapsed_days    integer not null default 0,
  scheduled_days  integer not null default 0,
  learning_steps  integer not null default 0,
  reps            integer not null default 0,
  lapses          integer not null default 0,
  state           smallint not null default 0 check (state between 0 and 3),
  last_review     timestamptz,
  -- Why the card was added: a wrong checkpoint answer or a passed checkpoint.
  added_from      text not null default 'checkpoint_pass'
                  check (added_from in ('checkpoint_pass', 'checkpoint_wrong')),
  created_at      timestamptz not null default now(),
  unique (student_id, question_id)
);

create index cards_student_due_idx on public.cards (student_id, due);
create index cards_student_topic_idx on public.cards (student_id, objective_id);

create table public.review_logs (
  id               uuid primary key default gen_random_uuid(),
  card_id          uuid not null references public.cards (id) on delete cascade,
  student_id       uuid not null references public.profiles (id) on delete cascade,
  -- 1 Again, 2 Hard, 3 Good, 4 Easy
  rating           smallint not null check (rating between 1 and 4),
  -- Auto-marked questions (MCQ, numeric): was the answer right? Null when self-rated.
  correct          boolean,
  -- The card's schedule BEFORE this review (ts-fsrs ReviewLog).
  state            smallint not null check (state between 0 and 3),
  due              timestamptz not null,
  stability        double precision not null,
  difficulty       double precision not null,
  elapsed_days     integer not null,
  last_elapsed_days integer not null,
  scheduled_days   integer not null,
  learning_steps   integer not null,
  reviewed_at      timestamptz not null default now()
);

create index review_logs_student_idx on public.review_logs (student_id, reviewed_at desc);
create index review_logs_card_idx on public.review_logs (card_id);

-- ---------------------------------------------------------------------------
-- Row-level security: read-only through the API.
-- ---------------------------------------------------------------------------
alter table public.cards enable row level security;
alter table public.review_logs enable row level security;

create policy "cards: student, linked adults, admins read"
  on public.cards for select to authenticated
  using ((select private.can_view_student(student_id)));

create policy "review_logs: student, linked adults, admins read"
  on public.review_logs for select to authenticated
  using ((select private.can_view_student(student_id)));

revoke all on public.cards, public.review_logs from anon, authenticated;
grant select on public.cards, public.review_logs to authenticated;
grant select, insert, update, delete on public.cards, public.review_logs to service_role;
