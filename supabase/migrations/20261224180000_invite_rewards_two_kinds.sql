-- A friend can now earn the inviter two rewards (Nimesh, 24 December 2026): one for studying on
-- 5 days in their first 30, and one when someone starts paying for the friend's Premium.
-- Rules: src/lib/invites/rewards.ts.
-- reward and rewarded_at stay as they are and hold the first; the second gets its own columns.
-- Nobody can see or write more than before: the policies and grants on referrals cover the new
-- columns (admins read, only server code writes), and the function is for server code only.

alter table public.referrals
  -- When the app saw that someone pays for the friend's Premium.
  add column friend_paid_at    timestamptz,
  add column paid_reward       text check (paid_reward in ('days', 'credit', 'none')),
  add column paid_rewarded_at  timestamptz,
  add check ((paid_reward is null) = (paid_rewarded_at is null));

-- Replaced by the one below, which is told which of the two rewards it's for.
drop function public.record_invite_reward(uuid, text, int, int);

-- The inviter's reward: 'days' or 'credit', or 'none' once they've had p_max this year (Melbourne),
-- counting both kinds. Returns what was recorded, or null if this one was already counted.
create function public.record_invite_reward(p_referral uuid, p_kind text, p_reward text, p_days int, p_max int) returns text
language plpgsql set search_path = '' as $$
declare
  v_inviter uuid;
  v_reward text := p_reward;
  v_year timestamp := date_trunc('year', now() at time zone 'Australia/Melbourne');
begin
  if p_kind is null or p_kind not in ('study', 'paid') then raise exception 'unknown kind of reward'; end if;
  select inviter_id into v_inviter from public.referrals
   where id = p_referral
     and case p_kind when 'study' then reward is null and friend_studied_at is not null
                     else paid_reward is null and friend_paid_at is not null end;
  if v_inviter is null then return null; end if;
  -- One reward at a time for each inviter, so two runs at once can't pass the limit.
  perform 1 from public.profiles where id = v_inviter for update;
  if v_reward <> 'none' and (
    select count(*) filter (where reward in ('days', 'credit') and date_trunc('year', rewarded_at at time zone 'Australia/Melbourne') = v_year)
         + count(*) filter (where paid_reward in ('days', 'credit') and date_trunc('year', paid_rewarded_at at time zone 'Australia/Melbourne') = v_year)
      from public.referrals where inviter_id = v_inviter
  ) >= p_max then v_reward := 'none'; end if;
  if p_kind = 'study' then
    update public.referrals set reward = v_reward, rewarded_at = now() where id = p_referral and reward is null;
  else
    update public.referrals set paid_reward = v_reward, paid_rewarded_at = now() where id = p_referral and paid_reward is null;
  end if;
  if not found then return null; end if;
  if v_reward = 'days' then
    insert into public.reward_days as d (student_id, ends_at) values (v_inviter, now() + make_interval(days => p_days))
    on conflict (student_id) do update set ends_at = greatest(d.ends_at, now()) + make_interval(days => p_days);
    update public.profiles set tier = 'premium' where id = v_inviter and tier = 'free';
  end if;
  return v_reward;
end $$;

revoke all on function public.record_invite_reward(uuid, text, text, int, int) from public, anon, authenticated;
grant execute on function public.record_invite_reward(uuid, text, text, int, int) to service_role;
