-- Payments: what a parent is paying for, copied from Stripe (src/lib/billing/).
-- Creates: subscriptions (at most one per student). Stripe is the record of truth; server
-- code copies it here when Stripe tells us something changed.
-- No card details, names, emails or addresses are kept: Stripe holds those.
-- Security model (CLAUDE.md 6.2):
--   * Only server code (service_role) writes, so nobody can give themselves a subscription.
--   * Linked parents and admins read. Students, mentors and anon get nothing.

create table public.subscriptions (
  student_id              uuid primary key references public.profiles (id) on delete cascade,
  -- Who pays. Kept empty if that parent's account is deleted.
  parent_id               uuid references public.profiles (id) on delete set null,
  stripe_customer_id      text not null,
  stripe_subscription_id  text not null unique,
  -- Stripe's own word for it: active, past_due, canceled and so on.
  status                  text not null,
  subject_ids             uuid[] not null check (cardinality(subject_ids) >= 1),
  -- Paid up to this moment.
  paid_until              timestamptz,
  -- True if it ends then instead of renewing.
  ending                  boolean not null default false,
  updated_at              timestamptz not null default now()
);
create index subscriptions_parent_idx on public.subscriptions (parent_id);

alter table public.subscriptions enable row level security;

create policy "subscriptions: linked parents and admins read"
  on public.subscriptions for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.student_links l
      where l.student_id = subscriptions.student_id
        and l.linked_user_id = (select auth.uid()) and l.relationship = 'parent'
    )
  );

revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;
