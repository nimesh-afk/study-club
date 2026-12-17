-- Adds VCE Psychology Units 3&4 as a subject (CLAUDE.md 1 "Subjects").
-- Data only: no new tables, no RLS or grant changes. Logged-in users can already
-- read subjects; topics and questions are added later as drafts for a mentor.
--
-- The study design covers Units 1 to 4, so the scope note tells the AI to use
-- only Units 3 and 4.

insert into public.subjects
  (code, name, current_study_design_version, level_label, grouping_label, scope_note)
values
  ('PSYC34', 'VCE Psychology Units 3&4', 'VCE Psychology 2023–2027', 'Units 3 and 4',
   'Area of study', 'Units 3 and 4 only (ignore Units 1 and 2)')
on conflict (code) do nothing;
