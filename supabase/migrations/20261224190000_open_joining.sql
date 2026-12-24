-- Anyone of 16 or over can join by themselves (Nimesh, 24 December 2026).
-- Before: a friend needed an invite link, and an admin said yes to each person.
-- Now: they fill in a form and type the code we email them. That code proves the email is
-- theirs, and only then is the account made. They still agree at /welcome before anything opens.
-- join_requests now holds people who haven't typed their code yet.
-- Security model (CLAUDE.md 6.2): no new table or policy. Admins read join_requests; only server
-- code (service_role) writes it or runs the function below. Sign-ups stay OFF in Supabase Auth.

-- People can come without a friend's link. If the friend who invited them leaves, they can still finish.
alter table public.join_requests
  alter column invited_by drop not null,
  drop constraint join_requests_invited_by_fkey,
  add constraint join_requests_invited_by_fkey
    foreign key (invited_by) references public.profiles (id) on delete set null,
  -- The log-in made for them, so it can be deleted if they never finish.
  add column user_id uuid unique references auth.users (id) on delete cascade;

comment on table public.join_requests is 'People who asked to join and have not typed their email code yet. Deleted when they do, or after a few days.';

-- Turns a request into an account: all of it or none of it. Running it twice changes nothing more.
-- The server calls it only for someone who has just proved the email is theirs.
-- Returns whether they have an account at the end.
create function public.finish_joining(p_user uuid, p_email text, p_tier text, p_subjects text[], p_count_referral boolean) returns boolean
language plpgsql set search_path = '' as $$
declare
  r public.join_requests;
begin
  delete from public.join_requests where email = p_email returning * into r;
  if exists (select 1 from public.profiles where id = p_user) then return true; end if;
  if r.id is null then return false; end if;
  insert into public.profiles (id, role, display_name, year_level, tier, agrees_for_self)
  values (p_user, 'student', r.display_name, r.year_level, p_tier, true);
  insert into public.student_subjects (student_id, subject_id)
  select p_user, s.id from public.subjects s where s.code = any (p_subjects) and s.code = any (r.subjects);
  if not found then raise exception 'no subjects'; end if;
  if p_count_referral and r.invited_by is not null then
    insert into public.referrals (inviter_id, friend_id) values (r.invited_by, p_user);
  end if;
  return true;
end $$;

revoke all on function public.finish_joining(uuid, text, text, text[], boolean) from public, anon, authenticated;
grant execute on function public.finish_joining(uuid, text, text, text[], boolean) to service_role;
