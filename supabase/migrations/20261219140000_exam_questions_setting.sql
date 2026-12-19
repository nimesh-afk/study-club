-- Who may be shown VCAA past exam questions (roadmap job 13). We don't have VCAA's
-- permission for paid use, so a new account gets original questions only unless an admin
-- says otherwise. Students already in the club keep everything.
-- Adds profiles.exam_questions. Security model (CLAUDE.md 6.2): no new table or policy.
-- Nobody can change it through the API (only display_name may be updated); server code
-- does it for an admin, and server code decides which questions a student gets.

alter table public.profiles
  add column exam_questions boolean not null default false;
comment on column public.profiles.exam_questions is
  'True if this student may be shown VCAA past exam questions. Not used for adults.';

update public.profiles set exam_questions = true where role = 'student';
