-- Study Club for tutors (roadmap job B). Built switched off: the app won't add or link a
-- tutor while TUTORS_OPEN is false (src/lib/tutors/rules.ts).
-- Adds a 'tutor' role and a 'tutor' link. No new tables, so no new grants.
-- Security model (CLAUDE.md 6.2), unchanged policies:
--   * A tutor reaches a student only through student_links, like a parent, so a tutor never
--     sees another tutor's students.
--   * private.can_view_student (any link): a tutor reads their own students' profiles, topic
--     progress, cards, review logs and subjects, the same as a parent.
--   * private.can_mentor_student (relationship = 'mentor' only): a tutor does NOT read notes,
--     quiz attempts, explanations, question flags or safety flags. Safety flags still go to the
--     student's linked mentors and admins.
--   * Only server code (the admin's People page) writes links and profiles' roles.
-- Run on its own: a new enum value can't be used in the transaction that adds it.

alter type public.user_role add value if not exists 'tutor';
alter type public.link_relationship add value if not exists 'tutor';
