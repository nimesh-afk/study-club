-- Adds VCE General Mathematics Units 3&4 as a subject (CLAUDE.md 1 "Subjects").
-- Data only: no new tables, no RLS or grant changes. Logged-in users can already
-- read subjects (students only the ones they're enrolled in); topics and
-- questions are added later as drafts for a mentor.
--
-- VCAA publishes one combined VCE Mathematics Study Design (2023) for Foundation,
-- General, Methods and Specialist, so the scope note tells the AI to use only
-- the General Mathematics Units 3 and 4 section.
--
-- The headings say "Topic area", not "Area of study": VCAA puts recursion,
-- matrices and networks together in one area of study, and we list them separately.

insert into public.subjects
  (code, name, current_study_design_version, level_label, grouping_label, scope_note)
values
  ('GENM34', 'VCE General Mathematics Units 3&4', 'VCE Mathematics 2023–2027', 'Units 3 and 4',
   'Topic area',
   'General Mathematics Units 3 and 4 only (ignore Units 1 and 2, and ignore Foundation, Mathematical Methods and Specialist Mathematics)')
on conflict (code) do nothing;
