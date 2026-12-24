-- The inviter's reward now comes when the friend starts paying for Premium, not after 3 study
-- days (Nimesh, 24 December 2026). Rules: src/lib/invites/rewards.ts.
-- Only the name of one column changes, and the function that reads it. No new table, and nobody
-- can see or write more than before: the policies and grants on referrals stay as they are, and
-- "create or replace" keeps the function for server code (service_role) only.

alter table public.referrals rename column friend_studied_at to friend_paid_at;
comment on column public.referrals.friend_paid_at is 'When the app saw that someone pays for the friend''s Premium.';

create or replace function public.record_invite_reward(p_referral uuid, p_reward text, p_days int, p_max int) returns text
language plpgsql set search_path = '' as $$
declare
  v_inviter uuid;
  v_reward text := p_reward;
begin
  select inviter_id into v_inviter from public.referrals
   where id = p_referral and reward is null and friend_paid_at is not null;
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
