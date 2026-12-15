-- Figures for questions (CLAUDE.md 5.3): a diagram, graph, structure or table
-- that a question needs, saved as an image and shown with the question.
-- Creates: the private "figures" Storage bucket. (questions.figure_path
-- already exists and mentors can already update it.)
-- Security model (CLAUDE.md 5.5, 6.2):
--   * Figures come from exam papers and the textbook (copyright), so the bucket
--     is PRIVATE. Mentors and admins upload, read, replace and delete them.
--   * Students never read the bucket themselves: server code makes a
--     short-lived signed link only for the question it is showing them,
--     the same way questions reach students one at a time.
--   * Parents and anon get nothing.
--   * Images only, at most 5 MB each. Path: <question_id>/<random id>.<ext>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('figures', 'figures', false, 5242880, array['image/png', 'image/jpeg', 'image/webp']);

create policy "figures bucket: mentors read"
  on storage.objects for select to authenticated
  using (bucket_id = 'figures' and (select private.is_mentor()));

create policy "figures bucket: mentors upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'figures' and (select private.is_mentor()));

create policy "figures bucket: mentors delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'figures' and (select private.is_mentor()));
