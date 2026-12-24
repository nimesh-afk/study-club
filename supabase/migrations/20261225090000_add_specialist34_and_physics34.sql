-- Adds VCE Specialist Mathematics Units 3&4 and VCE Physics Units 3&4 as subjects
-- (CLAUDE.md 1 "Subjects"). Data only: no new tables, no RLS or grant changes.
-- Students see a subject only once they're enrolled in it; topics, parts and
-- questions are added separately, after Nimesh's yes.
--
-- VCAA publishes one combined VCE Mathematics Study Design (2023) for Foundation,
-- General, Methods and Specialist, so the scope note tells the AI to use only the
-- Specialist Units 3 and 4 section. Both study designs end on 31 December 2027.

insert into public.subjects
  (code, name, current_study_design_version, level_label, grouping_label, scope_note)
values
  ('SPEC34', 'VCE Specialist Mathematics Units 3&4', 'VCE Mathematics 2023–2027', 'Units 3 and 4',
   'Area of study',
   'Specialist Mathematics Units 3 and 4 only (ignore Units 1 and 2, and ignore Foundation, General Mathematics and Mathematical Methods)'),
  ('PHYS34', 'VCE Physics Units 3&4', 'VCE Physics 2024–2027', 'Units 3 and 4',
   'Area of study',
   'Units 3 and 4 only (ignore Units 1 and 2)')
on conflict (code) do nothing;
