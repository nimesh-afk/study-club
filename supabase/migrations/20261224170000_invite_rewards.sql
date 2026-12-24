-- Rewards for inviting friends (Nimesh, 24 December 2026): a month of Premium each.
-- The friend's starts when they start; the inviter's comes once the friend has studied on
-- 3 different days. Rules: src/lib/invites/rewards.ts.
-- Creates:
--   * referrals: who invited whom, and the inviter's reward. One row for each friend let in.
--   * reward_days: until when a student has Premium from inviting or being invited.
-- Security model (CLAUDE.md 6.2):
--   * Only server code (service_role) writes, so nobody can give themselves Premium.
--   * referrals: admins read. The inviter gets a count from server code, never who.
--   * reward_days: the student and admins read. Mentors, parents and anon get nothing.
--   * Both go when the friend's account is deleted; the inviter's side is emptied if theirs is.

create table public.referrals (
  id                 uuid primary key default gen_random_uuid(),
  inviter_id         uuid references public.profiles (id) on delete set null,
  friend_id          uuid not null unique references public.profiles (id) on delete cascade,
  -- When the friend agreed at their first log-in: their month and the days we count start here.
  friend_started_at  timestamptz,
  -- When the app saw the friend had studied on enough days.
  friend_studied_at  timestamptz,
  -- What the inviter got: days of Premium, money off the payer's next bill, or nothing
  -- (they already have Premium from the club, or have reached the yearly limit).
  reward             text check (reward in ('days', 'credit', 'none')),
  rewarded_at        timestamptz,
  created_at         timestamptz not null default now(),
  check (inviter_id <> friend_id),
  check ((reward is null) = (rewarded_at is null))
);
create index referrals_inviter_idx on public.referrals (inviter_id);

create table public.reward_days (
  student_id  uuid primary key references public.profiles (id) on delete cascade,
  ends_at     timestamptz not null
);

alter table public.referrals enable row level security;
alter table public.reward_days enable row level security;

create policy "referrals: admins read"
  on public.referrals for select to authenticated
  using ((select private.is_admin()));
create policy "reward_days: own or admin"
  on public.reward_days for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));

revoke all on public.referrals, public.reward_days from anon, authenticated;
grant select on public.referrals, public.reward_days to authenticated;
grant select, insert, update, delete on public.referrals, public.reward_days to service_role;

-- Each of these does all of its job or none of it, and running one twice changes nothing more.

-- The friend's own month. Starts once, when they have agreed to join.
create function public.start_friend_days(p_friend uuid, p_days int) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.referrals r set friend_started_at = now()
   where r.friend_id = p_friend and r.friend_started_at is null
     and exists (select 1 from public.profiles p where p.id = p_friend and p.self_agreed_at is not null);
  if not found then return false; end if;
  insert into public.reward_days (student_id, ends_at)
  select p.id, now() + make_interval(days => p_days) from public.profiles p where p.id = p_friend and p.tier = 'premium'
  on conflict (student_id) do nothing;
  return true;
end $$;

-- The inviter's reward: 'days' or 'credit', or 'none' once they've had p_max this year (Melbourne).
-- Returns what was recorded, or null if this friend was already counted.
create function public.record_invite_reward(p_referral uuid, p_reward text, p_days int, p_max int) returns text
language plpgsql set search_path = '' as $$
declare
  v_inviter uuid;
  v_reward text := p_reward;
begin
  select inviter_id into v_inviter from public.referrals
   where id = p_referral and reward is null and friend_studied_at is not null;
  if v_inviter is null then return null; end if;
  -- One reward at a time for each inviter, so two runs at once can't pass the limit.
  perform 1 from public.profiles where id = v_inviter for update;
  if v_reward <> 'none' and (
    select count(*) from public.referrals
     where inviter_id = v_inviter and reward in ('days', 'credit')
       and date_trunc('year', rewarded_at at time zone 'Australia/Melbourne') = date_trunc('year', now() at time zone 'Australia/Melbourne')
  ) >= p_max then v_reward := 'none'; end if;
  update public.referrals set reward = v_reward, rewarded_at = now() where id = p_referral and reward is null;
  if not found then return null; end if;
  if v_reward = 'days' then
    insert into public.reward_days as d (student_id, ends_at) values (v_inviter, now() + make_interval(days => p_days))
    on conflict (student_id) do update set ends_at = greatest(d.ends_at, now()) + make_interval(days => p_days);
    update public.profiles set tier = 'premium' where id = v_inviter and tier = 'free';
  end if;
  return v_reward;
end $$;

-- Days that have run out: back to Free, keeping one subject. Progress in the others stays.
create function public.end_reward_days(p_student uuid, p_keep_subject uuid) returns boolean
language plpgsql set search_path = '' as $$
begin
  delete from public.reward_days where student_id = p_student and ends_at <= now();
  if not found then return false; end if;
  update public.profiles set tier = 'free' where id = p_student and tier = 'premium';
  if found and p_keep_subject is not null then
    delete from public.student_subjects where student_id = p_student and subject_id <> p_keep_subject;
  end if;
  return true;
end $$;

revoke all on function public.start_friend_days(uuid, int), public.record_invite_reward(uuid, text, int, int), public.end_reward_days(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.start_friend_days(uuid, int), public.record_invite_reward(uuid, text, int, int), public.end_reward_days(uuid, uuid)
  to service_role;
