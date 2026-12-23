-- Parts of topics, for the parts map (heat map). Each topic (objectives row) is split into
-- a few small parts, in Study Club's own words, and each question is tagged with the one or
-- two parts it tests. A student's score on a part comes from their answers to its questions.
-- Creates: topic_parts, question_parts.
-- Security model (CLAUDE.md 6.2):
--   * topic_parts: read by anyone who can read the topic (approved parts of approved topics in
--     subjects they can see, through objectives' own RLS); admins read every part.
--   * question_parts: admins only, like questions. Students and parents get their scores from
--     server code, as numbers.
--   * Nobody writes through the API: parts and tags are loaded by the admin (SQL or server code).
--   * anon gets nothing.

create table public.topic_parts (
  id            uuid primary key default gen_random_uuid(),
  objective_id  uuid not null references public.objectives (id) on delete cascade,
  -- "T04.3": the topic's code, a dot and the part's number. Unique within the topic.
  code          text not null check (char_length(code) between 1 and 20),
  title         text not null check (char_length(title) between 1 and 80),
  description   text not null check (char_length(description) between 1 and 300),
  sort_order    integer not null default 0,
  status        text not null default 'draft' check (status in ('draft', 'approved', 'retired')),
  created_at    timestamptz not null default now(),
  unique (objective_id, code)
);
create index topic_parts_objective_idx on public.topic_parts (objective_id, sort_order);

create table public.question_parts (
  question_id  uuid not null references public.questions (id) on delete cascade,
  part_id      uuid not null references public.topic_parts (id) on delete cascade,
  -- 1 = the main part the question tests, 2 = a second part it also tests.
  position     smallint not null default 1 check (position in (1, 2)),
  primary key (question_id, part_id)
);
create index question_parts_part_idx on public.question_parts (part_id);

alter table public.topic_parts enable row level security;
alter table public.question_parts enable row level security;

create policy "topic_parts: read with the topic"
  on public.topic_parts for select to authenticated
  using (
    (select private.is_admin())
    or (
      status = 'approved'
      -- objectives' RLS decides which topics this person can see.
      and exists (select 1 from public.objectives o where o.id = topic_parts.objective_id and o.status = 'approved')
    )
  );

create policy "question_parts: admins read"
  on public.question_parts for select to authenticated
  using ((select private.is_admin()));

revoke all on public.topic_parts, public.question_parts from anon, authenticated;
grant select on public.topic_parts, public.question_parts to authenticated;
grant select, insert, update, delete on public.topic_parts, public.question_parts to service_role;
