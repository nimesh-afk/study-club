-- How the state did on past exam questions (CLAUDE.md 9, 17 Dec 2026): the percentage of
-- all VCE students who got full marks, from VCAA's external assessment reports.
-- The ratings use it as the question's starting difficulty. Null: no state result.
-- No new table, so the existing RLS policies and grants on questions apply (mentors and admins only).
alter table public.questions
  add column state_pct smallint check (state_pct between 0 and 100);

-- VCE Chemistry Units 3 and 4, 2024 and 2025 exams (158 questions).
update public.questions q
set state_pct = v.pct
from (values
  ('VCAA 2024 Section A Q1', 54), ('VCAA 2024 Section A Q2', 40), ('VCAA 2024 Section A Q3', 45),
  ('VCAA 2024 Section A Q4', 49), ('VCAA 2024 Section A Q5', 54), ('VCAA 2024 Section A Q6', 43),
  ('VCAA 2024 Section A Q7', 63), ('VCAA 2024 Section A Q8', 51), ('VCAA 2024 Section A Q9', 29),
  ('VCAA 2024 Section A Q11', 73), ('VCAA 2024 Section A Q12', 32), ('VCAA 2024 Section A Q13', 82),
  ('VCAA 2024 Section A Q14', 58), ('VCAA 2024 Section A Q16', 49), ('VCAA 2024 Section A Q17', 38),
  ('VCAA 2024 Section A Q18', 48), ('VCAA 2024 Section A Q19', 34), ('VCAA 2024 Section A Q20', 51),
  ('VCAA 2024 Section A Q21', 42), ('VCAA 2024 Section A Q22', 49), ('VCAA 2024 Section A Q23', 59),
  ('VCAA 2024 Section A Q24', 26), ('VCAA 2024 Section A Q25', 50), ('VCAA 2024 Section A Q26', 63),
  ('VCAA 2024 Section A Q28', 63), ('VCAA 2024 Section A Q29', 57), ('VCAA 2024 Section A Q30', 81),
  ('VCAA 2024 Section B Q1a', 11), ('VCAA 2024 Section B Q1b(i)', 69), ('VCAA 2024 Section B Q1b(ii)', 26),
  ('VCAA 2024 Section B Q1b(iii)', 29), ('VCAA 2024 Section B Q2a(i)', 73),
  ('VCAA 2024 Section B Q2a(ii)', 75), ('VCAA 2024 Section B Q2b', 70), ('VCAA 2024 Section B Q2c', 69),
  ('VCAA 2024 Section B Q2d(i)', 50), ('VCAA 2024 Section B Q2d(ii)', 60), ('VCAA 2024 Section B Q3a', 64),
  ('VCAA 2024 Section B Q3b(i)', 65), ('VCAA 2024 Section B Q3b(ii)', 76),
  ('VCAA 2024 Section B Q3b(iii)', 52), ('VCAA 2024 Section B Q3c(i)', 71),
  ('VCAA 2024 Section B Q3c(ii)', 64), ('VCAA 2024 Section B Q3c(iii)', 9), ('VCAA 2024 Section B Q4a', 86),
  ('VCAA 2024 Section B Q4b', 34), ('VCAA 2024 Section B Q4c', 13), ('VCAA 2024 Section B Q4d', 18),
  ('VCAA 2024 Section B Q5a(i)', 62), ('VCAA 2024 Section B Q5a(ii)', 66),
  ('VCAA 2024 Section B Q5a(iii)', 51), ('VCAA 2024 Section B Q5b(i)', 9),
  ('VCAA 2024 Section B Q5b(ii)', 23), ('VCAA 2024 Section B Q5b(iii)', 13), ('VCAA 2024 Section B Q6a', 68),
  ('VCAA 2024 Section B Q6b(i)', 75), ('VCAA 2024 Section B Q6b(ii)', 50), ('VCAA 2024 Section B Q6c', 19),
  ('VCAA 2024 Section B Q6d(i)', 20), ('VCAA 2024 Section B Q6d(ii)', 32),
  ('VCAA 2024 Section B Q6d(iii)', 20), ('VCAA 2024 Section B Q6d(iv)', 19), ('VCAA 2024 Section B Q6e', 20),
  ('VCAA 2024 Section B Q7a(i)', 76), ('VCAA 2024 Section B Q7a(ii)', 25),
  ('VCAA 2024 Section B Q7a(iii)', 6), ('VCAA 2024 Section B Q7b(i)', 69),
  ('VCAA 2024 Section B Q7b(ii)', 60), ('VCAA 2024 Section B Q7c(i)', 33),
  ('VCAA 2024 Section B Q7c(ii)', 59), ('VCAA 2024 Section B Q7c(iii)', 7),
  ('VCAA 2024 Section B Q8a(i)', 50), ('VCAA 2024 Section B Q8a(ii)', 37), ('VCAA 2024 Section B Q8b(i)', 61),
  ('VCAA 2024 Section B Q8b(ii)', 43), ('VCAA 2024 Section B Q8b(iii)', 27),
  ('VCAA 2024 Section B Q8b(iv)', 1), ('VCAA 2024 Section B Q8c(i)', 69), ('VCAA 2024 Section B Q8c(ii)', 17),
  ('VCAA 2024 Section B Q8d(i)', 33), ('VCAA 2024 Section B Q8d(ii)', 87), ('VCAA 2024 Section B Q9a(i)', 39),
  ('VCAA 2024 Section B Q9a(ii)', 51), ('VCAA 2024 Section B Q9b', 23), ('VCAA 2025 Section A Q1', 92),
  ('VCAA 2025 Section A Q2', 34), ('VCAA 2025 Section A Q3', 71), ('VCAA 2025 Section A Q4', 83),
  ('VCAA 2025 Section A Q5', 93), ('VCAA 2025 Section A Q6', 56), ('VCAA 2025 Section A Q7', 24),
  ('VCAA 2025 Section A Q8', 29), ('VCAA 2025 Section A Q9', 57), ('VCAA 2025 Section A Q11', 80),
  ('VCAA 2025 Section A Q12', 62), ('VCAA 2025 Section A Q13', 61), ('VCAA 2025 Section A Q14', 62),
  ('VCAA 2025 Section A Q15', 56), ('VCAA 2025 Section A Q16', 67), ('VCAA 2025 Section A Q17', 49),
  ('VCAA 2025 Section A Q18', 41), ('VCAA 2025 Section A Q19', 34), ('VCAA 2025 Section A Q20', 64),
  ('VCAA 2025 Section A Q21', 84), ('VCAA 2025 Section A Q22', 75), ('VCAA 2025 Section A Q23', 63),
  ('VCAA 2025 Section A Q24', 64), ('VCAA 2025 Section A Q25', 59), ('VCAA 2025 Section A Q26', 60),
  ('VCAA 2025 Section A Q27', 41), ('VCAA 2025 Section A Q28', 45), ('VCAA 2025 Section A Q29', 50),
  ('VCAA 2025 Section A Q30', 67), ('VCAA 2025 Section B Q1a', 42), ('VCAA 2025 Section B Q1b', 73),
  ('VCAA 2025 Section B Q1c(i)', 68), ('VCAA 2025 Section B Q1c(ii)', 65), ('VCAA 2025 Section B Q1d', 12),
  ('VCAA 2025 Section B Q1e', 8), ('VCAA 2025 Section B Q2a', 49), ('VCAA 2025 Section B Q2b', 6),
  ('VCAA 2025 Section B Q2c', 10), ('VCAA 2025 Section B Q2d', 45), ('VCAA 2025 Section B Q2e', 23),
  ('VCAA 2025 Section B Q3a', 88), ('VCAA 2025 Section B Q3b(i)', 56), ('VCAA 2025 Section B Q3b(ii)', 37),
  ('VCAA 2025 Section B Q3c', 12), ('VCAA 2025 Section B Q3d', 28), ('VCAA 2025 Section B Q4a(i)', 48),
  ('VCAA 2025 Section B Q4a(ii)', 17), ('VCAA 2025 Section B Q4b(i)', 29),
  ('VCAA 2025 Section B Q4b(ii)', 77), ('VCAA 2025 Section B Q4c(i)', 86),
  ('VCAA 2025 Section B Q4c(ii)', 41), ('VCAA 2025 Section B Q4c(iii)', 10), ('VCAA 2025 Section B Q4d', 5),
  ('VCAA 2025 Section B Q4e', 19), ('VCAA 2025 Section B Q4f(i)', 15), ('VCAA 2025 Section B Q4f(ii)', 27),
  ('VCAA 2025 Section B Q5a(i)', 20), ('VCAA 2025 Section B Q5a(ii)', 7),
  ('VCAA 2025 Section B Q5a(iii)', 75), ('VCAA 2025 Section B Q5b(i)', 57),
  ('VCAA 2025 Section B Q5b(ii)', 46), ('VCAA 2025 Section B Q5c(i)', 14), ('VCAA 2025 Section B Q5c(ii)', 8),
  ('VCAA 2025 Section B Q6a', 43), ('VCAA 2025 Section B Q6b', 22), ('VCAA 2025 Section B Q6c(i)', 90),
  ('VCAA 2025 Section B Q6c(ii)', 66), ('VCAA 2025 Section B Q6d', 65), ('VCAA 2025 Section B Q6e', 13),
  ('VCAA 2025 Section B Q6f', 17), ('VCAA 2025 Section B Q6g', 5), ('VCAA 2025 Section B Q6h', 36),
  ('VCAA 2025 Section B Q7a', 15), ('VCAA 2025 Section B Q7b', 15)
) as v (source_ref, pct)
where q.source_ref = v.source_ref
  and q.subject_id = (select id from public.subjects where code = 'CHEM34');
