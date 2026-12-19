-- Separate accounts: a mentor reaches only the students linked to them.
-- Students' own data was already limited to the student, linked adults and admins.
-- What was still shared: every mentor could read, change and delete the whole
-- question bank, the draft topics, and the source documents (textbooks and exams).
-- Now only admins can. Mentors still read approved topics; the questions their
-- students flagged reach them through server code (src/lib/flags/service.ts).
-- Changes policies only: no table, column, grant or data.

alter policy "questions: mentors read" on public.questions using ((select private.is_admin()));
alter policy "questions: mentors add" on public.questions with check ((select private.is_admin()));
alter policy "questions: mentors update" on public.questions
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "questions: mentors delete drafts" on public.questions
  using ((select private.is_admin()) and status = 'draft');
alter policy "questions: mentors read" on public.questions rename to "questions: admins read";
alter policy "questions: mentors add" on public.questions rename to "questions: admins add";
alter policy "questions: mentors update" on public.questions rename to "questions: admins update";
alter policy "questions: mentors delete drafts" on public.questions rename to "questions: admins delete drafts";

alter policy "objectives: read approved in visible subjects, or all if mentor" on public.objectives
  using (
    (select private.is_admin())
    or (status = 'approved' and subject_id in (select private.visible_subject_ids()))
  );
alter policy "objectives: mentors add" on public.objectives with check ((select private.is_admin()));
alter policy "objectives: mentors update" on public.objectives
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "objectives: mentors delete drafts" on public.objectives
  using ((select private.is_admin()) and status = 'draft');
alter policy "objectives: read approved in visible subjects, or all if mentor" on public.objectives
  rename to "objectives: read approved in visible subjects, or all if admin";
alter policy "objectives: mentors add" on public.objectives rename to "objectives: admins add";
alter policy "objectives: mentors update" on public.objectives rename to "objectives: admins update";
alter policy "objectives: mentors delete drafts" on public.objectives rename to "objectives: admins delete drafts";

alter policy "objective_prereqs: read approved pairs, or all if mentor" on public.objective_prereqs
  using (
    (select private.is_admin())
    or (
      exists (select 1 from public.objectives o where o.id = objective_id and o.status = 'approved')
      and exists (select 1 from public.objectives o where o.id = prereq_id and o.status = 'approved')
    )
  );
alter policy "objective_prereqs: mentors add" on public.objective_prereqs with check ((select private.is_admin()));
alter policy "objective_prereqs: mentors remove" on public.objective_prereqs using ((select private.is_admin()));
alter policy "objective_prereqs: read approved pairs, or all if mentor" on public.objective_prereqs
  rename to "objective_prereqs: read approved pairs, or all if admin";
alter policy "objective_prereqs: mentors add" on public.objective_prereqs rename to "objective_prereqs: admins add";
alter policy "objective_prereqs: mentors remove" on public.objective_prereqs rename to "objective_prereqs: admins remove";

alter policy "source_documents: mentors read" on public.source_documents using ((select private.is_admin()));
alter policy "source_documents: mentors add, as themselves" on public.source_documents
  with check ((select private.is_admin()) and uploaded_by = (select auth.uid()));
alter policy "source_documents: mentors update" on public.source_documents
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "source_documents: mentors delete" on public.source_documents using ((select private.is_admin()));
alter policy "source_documents: mentors read" on public.source_documents rename to "source_documents: admins read";
alter policy "source_documents: mentors add, as themselves" on public.source_documents
  rename to "source_documents: admins add, as themselves";
alter policy "source_documents: mentors update" on public.source_documents rename to "source_documents: admins update";
alter policy "source_documents: mentors delete" on public.source_documents rename to "source_documents: admins delete";

alter policy "chunks: mentors read" on public.chunks using ((select private.is_admin()));
alter policy "chunks: mentors read" on public.chunks rename to "chunks: admins read";
alter policy "chunk_objectives: mentors read" on public.chunk_objectives using ((select private.is_admin()));
alter policy "chunk_objectives: mentors add" on public.chunk_objectives with check ((select private.is_admin()));
alter policy "chunk_objectives: mentors remove" on public.chunk_objectives using ((select private.is_admin()));
alter policy "chunk_objectives: mentors read" on public.chunk_objectives rename to "chunk_objectives: admins read";
alter policy "chunk_objectives: mentors add" on public.chunk_objectives rename to "chunk_objectives: admins add";
alter policy "chunk_objectives: mentors remove" on public.chunk_objectives rename to "chunk_objectives: admins remove";

alter policy "sources bucket: mentors read" on storage.objects
  using (bucket_id = 'sources' and (select private.is_admin()));
alter policy "sources bucket: mentors upload" on storage.objects
  with check (bucket_id = 'sources' and (select private.is_admin()));
alter policy "sources bucket: mentors delete" on storage.objects
  using (bucket_id = 'sources' and (select private.is_admin()));
alter policy "sources bucket: mentors read" on storage.objects rename to "sources bucket: admins read";
alter policy "sources bucket: mentors upload" on storage.objects rename to "sources bucket: admins upload";
alter policy "sources bucket: mentors delete" on storage.objects rename to "sources bucket: admins delete";
alter policy "figures bucket: mentors read" on storage.objects
  using (bucket_id = 'figures' and (select private.is_admin()));
alter policy "figures bucket: mentors upload" on storage.objects
  with check (bucket_id = 'figures' and (select private.is_admin()));
alter policy "figures bucket: mentors delete" on storage.objects
  using (bucket_id = 'figures' and (select private.is_admin()));
alter policy "figures bucket: mentors read" on storage.objects rename to "figures bucket: admins read";
alter policy "figures bucket: mentors upload" on storage.objects rename to "figures bucket: admins upload";
alter policy "figures bucket: mentors delete" on storage.objects rename to "figures bucket: admins delete";
