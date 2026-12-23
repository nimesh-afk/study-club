-- Premium payments with Stripe, test mode (roadmap job A; replaces #91's unapplied
-- 20261219150000_subscriptions). Stripe is the record of truth; server code copies what it
-- needs here when Stripe tells us something changed (src/lib/billing/).
-- Creates:
--   * subscriptions: at most one per student.
--   * stripe_events: the Stripe messages already handled, so each is handled once.
-- No card details, names, emails or addresses are kept: Stripe holds those.
-- Security model (CLAUDE.md 6.2):
--   * Only server code (service_role) writes, so nobody can give themselves Premium.
--   * subscriptions: the student, linked parents and admins read. Mentors and anon get nothing.
--   * stripe_events: server code only (RLS on, no policies, no grant to authenticated).

create table public.subscriptions (
  student_id              uuid primary key references public.profiles (id) on delete cascade,
  -- Who pays: a linked parent, or the student themself (16 or over). Kept empty if that
  -- account is deleted (its subscription is cancelled first).
  payer_id                uuid references public.profiles (id) on delete set null,
  stripe_customer_id      text not null,
  stripe_subscription_id  text not null unique,
  -- Stripe's own word for it: active, past_due, canceled and so on.
  status                  text not null,
  -- Paid up to this moment.
  paid_until              timestamptz,
  -- True if it ends then instead of renewing.
  ending                  boolean not null default false,
  -- The first failed payment since the last one that went through (grace: src/lib/billing/rules.ts).
  payment_failed_at       timestamptz,
  -- The last refund Stripe told us about. What a refund changes is Nimesh's rule, not chosen yet,
  -- so for now it's only recorded and shown to the admin.
  last_refund_at          timestamptz,
  -- The last dispute or fraud warning Stripe told us about. Changes no tier: shown to the admin,
  -- who answers it in Stripe.
  last_dispute_at         timestamptz,
  -- The one subject the student had on Free before paying: kept when Premium ends.
  free_subject_id         uuid references public.subjects (id) on delete set null,
  updated_at              timestamptz not null default now()
);
create index subscriptions_payer_idx on public.subscriptions (payer_id);
create index subscriptions_customer_idx on public.subscriptions (stripe_customer_id);

alter table public.subscriptions enable row level security;

create policy "subscriptions: the student, linked parents and admins read"
  on public.subscriptions for select to authenticated
  using (
    (select private.is_admin())
    or student_id = (select auth.uid())
    or exists (
      select 1 from public.student_links l
      where l.student_id = subscriptions.student_id
        and l.linked_user_id = (select auth.uid()) and l.relationship = 'parent'
    )
  );

revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

create table public.stripe_events (
  id          text primary key, -- Stripe's event id (evt_...)
  type        text not null,
  handled_at  timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
-- No policies: nobody but server code reads or writes it.
revoke all on public.stripe_events from anon, authenticated;
grant select, insert, delete on public.stripe_events to service_role;
