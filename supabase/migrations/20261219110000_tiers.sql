-- Tiers: what a student's account includes (src/lib/tiers.ts has the rules).
-- Adds profiles.tier, puts every student already here on Premium so nobody loses
-- anything, and adds a function for one person's AI spend this month.
-- Security model (CLAUDE.md 6.2): no new table or policy. People who can already read a
-- profile can read its tier. Nobody can change a tier through the API (only
-- display_name may be updated); server code does it for an admin.

alter table public.profiles
  add column tier text not null default 'free' check (tier in ('free', 'premium', 'mentor'));
comment on column public.profiles.tier is 'What a student account includes. Not used for adults.';

update public.profiles set tier = 'premium' where role = 'student';

-- One person's AI spend so far this calendar month (Melbourne time), in US cents.
create function public.ai_spend_this_month_cents_for(person uuid)
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(cost_cents), 0)
  from public.ai_usage
  where user_id = person
    and created_at >= date_trunc('month', now() at time zone 'Australia/Melbourne')
                      at time zone 'Australia/Melbourne';
$$;
revoke all on function public.ai_spend_this_month_cents_for(uuid) from public, anon, authenticated;
grant execute on function public.ai_spend_this_month_cents_for(uuid) to service_role;
