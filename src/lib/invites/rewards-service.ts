// Server-only jobs for invite rewards (rules in rewards.ts). Uses the admin client, because
// nobody may write their own reward or tier. Never logs who anyone is.
import { createAdminClient } from "@/lib/supabase/admin";
import { allRows } from "@/lib/supabase/all-rows";
import { CURRENCY, givesAccess } from "@/lib/billing/rules";
import { currentBillingMode, stripe } from "@/lib/billing/stripe";
import { loadStudentAnswers } from "@/lib/progress/service";
import { MAX_REWARDS_PER_YEAR, REWARDS, REWARD_DAYS, friendPays, hasStudiedEnough, rewardFor, subjectToKeep, type Inviter, type RewardKind } from "./rewards";

type Admin = ReturnType<typeof createAdminClient>;
type Referral = { id: string; inviter_id: string };

// Where each kind of reward is kept on the referral.
const COLUMNS = {
  study: { reached: "friend_studied_at", reward: "reward", at: "rewarded_at" },
  paid: { reached: "friend_paid_at", reward: "paid_reward", at: "paid_rewarded_at" },
} as const;

// Until when this student has Premium from inviting or being invited, or null. Also null if the
// table can't be read: then nothing about the account changes.
export async function rewardDaysEnd(admin: Admin, studentId: string): Promise<string | null> {
  const { data } = await admin.from("reward_days").select("ends_at").eq("student_id", studentId).maybeSingle();
  return data?.ends_at ?? null;
}

// How many rewards this student has earned. A count only: never who, or what they did.
export async function rewardsEarned(admin: Admin, studentId: string): Promise<number> {
  const counts = await Promise.all(
    Object.values(COLUMNS).map(({ reward }) =>
      admin.from("referrals").select("id", { count: "exact", head: true }).eq("inviter_id", studentId).in(reward, ["days", "credit"]),
    ),
  );
  return counts.reduce((sum, { count }) => sum + (count ?? 0), 0);
}

// The friend has agreed to join, so their month starts. Safe to run twice.
export async function startFriendDays(admin: Admin, friendId: string): Promise<boolean> {
  const { error } = await admin.rpc("start_friend_days", { p_friend: friendId, p_days: REWARD_DAYS });
  if (error) console.error("starting reward days failed", error.code);
  return !error;
}

// Runs every day by itself (/api/clean-up). Safe to run at any time, and twice at once.
export async function runInviteRewards(): Promise<boolean> {
  const admin = createAdminClient();
  // Rewards first, so days that end tonight are carried on by a reward earned today.
  const steps = [
    startMissedFriends,
    findFriendsWhoStudied,
    findFriendsWhoPay,
    (a: Admin) => giveRewards(a, "study"),
    (a: Admin) => giveRewards(a, "paid"),
    endFinishedDays,
  ];
  let worked = true;
  for (const step of steps) if (!(await step(admin))) worked = false;
  return worked;
}

// Runs a job for each row. One that fails doesn't stop the others, and is tried again tomorrow.
async function forEach<T>(what: string, rows: { data: T[] | null; error: { code: string } | null }, job: (row: T) => Promise<boolean>): Promise<boolean> {
  if (rows.error) console.error(what, "couldn't be read", rows.error.code);
  let worked = !rows.error;
  for (const row of rows.data ?? []) {
    const ok = await job(row).catch(() => false);
    if (!ok) console.error(what, "failed for one student");
    worked &&= ok;
  }
  return worked;
}

// Friends who agreed, but whose month didn't start then.
async function startMissedFriends(admin: Admin) {
  const rows = await admin.from("referrals").select("friend_id").is("friend_started_at", null).limit(1000);
  return forEach("reward starts", rows, (r) => startFriendDays(admin, r.friend_id));
}

async function findFriendsWhoStudied(admin: Admin) {
  // A week extra, so a friend whose fifth day was their last still counts if a night's run was missed.
  const since = new Date(Date.now() - (REWARD_DAYS + 7) * 86_400_000).toISOString();
  let waiting: { id: string; friend_id: string; friend_started_at: string }[];
  try {
    waiting = await allRows<(typeof waiting)[number]>((from, to) =>
      admin
        .from("referrals")
        .select("id, friend_id, friend_started_at")
        .is("friend_studied_at", null)
        .gte("friend_started_at", since)
        .order("id")
        .range(from, to),
    );
  } catch {
    console.error("friends' study days couldn't be read");
    return false;
  }
  return forEach("friends' study days", { data: waiting, error: null }, async (r) => {
    const { quizzes, reviews } = await loadStudentAnswers(admin, r.friend_id);
    if (!hasStudiedEnough([...quizzes, ...reviews].map((s) => s.at), r.friend_started_at)) return true;
    const { error } = await admin.from("referrals").update({ friend_studied_at: new Date().toISOString() }).eq("id", r.id);
    return !error;
  });
}

async function findFriendsWhoPay(admin: Admin) {
  let waiting: { id: string; friend_id: string }[];
  let plans: { student_id: string; status: string; last_refund_at: string | null }[];
  try {
    [waiting, plans] = await Promise.all([
      allRows<(typeof waiting)[number]>((from, to) =>
        admin.from("referrals").select("id, friend_id").is("friend_paid_at", null).order("id").range(from, to),
      ),
      allRows<(typeof plans)[number]>((from, to) =>
        admin.from("subscriptions").select("student_id, status, last_refund_at").eq("status", "active").order("student_id").range(from, to),
      ),
    ]);
  } catch {
    console.error("friends' plans couldn't be read");
    return false;
  }
  const paying = new Set(plans.filter(friendPays).map((p) => p.student_id));
  return forEach("friends' plans", { data: waiting.filter((r) => paying.has(r.friend_id)), error: null }, async (r) => {
    const { error } = await admin.from("referrals").update({ friend_paid_at: new Date().toISOString() }).eq("id", r.id);
    return !error;
  });
}

async function giveRewards(admin: Admin, kind: RewardKind) {
  const { reached, reward } = COLUMNS[kind];
  const rows = await admin
    .from("referrals")
    .select("id, inviter_id")
    .not(reached, "is", null)
    .is(reward, null)
    .not("inviter_id", "is", null)
    .order(reached)
    .limit(1000);
  return forEach("rewards", rows as { data: Referral[] | null; error: typeof rows.error }, (r) => giveReward(admin, r, kind));
}

async function giveReward(admin: Admin, r: Referral, kind: RewardKind): Promise<boolean> {
  const [{ data: person, error }, { data: days, error: daysError }, { data: sub, error: subError }] = await Promise.all([
    admin.from("profiles").select("tier").eq("id", r.inviter_id).maybeSingle(),
    admin.from("reward_days").select("ends_at").eq("student_id", r.inviter_id).maybeSingle(),
    admin.from("subscriptions").select("status, ending, stripe_customer_id").eq("student_id", r.inviter_id).maybeSingle(),
  ]);
  if (error || daysError || subError || !person) return false;
  const reward = rewardFor({ ...person, hasRewardDays: days !== null, subscription: sub } as Inviter);
  if (reward === "wait" || (reward === "credit" && currentBillingMode() === "off")) return true;

  const { data: recorded, error: recordError } = await admin.rpc("record_invite_reward", {
    p_referral: r.id,
    p_kind: kind,
    p_reward: reward,
    p_days: REWARDS[kind].days,
    p_max: MAX_REWARDS_PER_YEAR,
  });
  if (recordError) return false;
  if (recorded !== "credit") return true;
  try {
    await creditNextBill(sub!.stripe_customer_id, `${kind}-${r.id}`, REWARDS[kind].creditCents);
    return true;
  } catch {
    // Not given, so not recorded: tomorrow's run tries again.
    await admin.from("referrals").update({ [COLUMNS[kind].reward]: null, [COLUMNS[kind].at]: null }).eq("id", r.id);
    return false;
  }
}

// Money off the payer's next bill. Looks first, in case an earlier try reached Stripe
// but its answer didn't reach us.
async function creditNextBill(customerId: string, rewardId: string, cents: number): Promise<void> {
  const path = `/customers/${encodeURIComponent(customerId)}/balance_transactions`;
  const past = await stripe<{ data: { metadata: Record<string, string> | null }[] }>("GET", `${path}?limit=100`);
  if (past.data.some((t) => t.metadata?.reward_id === rewardId)) return;
  await stripe(
    "POST",
    path,
    { amount: -cents, currency: CURRENCY, description: "Reward for inviting a friend", metadata: { reward_id: rewardId } },
    `invite-reward-${rewardId}`,
  );
}

async function endFinishedDays(admin: Admin) {
  const rows = await admin.from("reward_days").select("student_id").lte("ends_at", new Date().toISOString()).limit(1000);
  return forEach("ending reward days", rows, async ({ student_id }) => {
    // Someone pays for them now, so only the days go: the plan carries on.
    const { data: sub, error: subError } = await admin.from("subscriptions").select("status, payment_failed_at").eq("student_id", student_id).maybeSingle();
    if (subError) return false;
    if (sub && givesAccess(sub.status, sub.payment_failed_at)) {
      const { error } = await admin.from("reward_days").delete().eq("student_id", student_id);
      return !error;
    }
    const [{ data: enrolled, error }, { quizzes, reviews }] = await Promise.all([
      admin.from("student_subjects").select("subject_id, subjects (name)").eq("student_id", student_id),
      loadStudentAnswers(admin, student_id),
    ]);
    if (error) return false;
    const subjects = enrolled.map((e) => ({ id: e.subject_id as string, name: (e.subjects as unknown as { name: string } | null)?.name ?? "" }));
    const { data: topics, error: topicsError } = await admin.from("objectives").select("id, subject_id").in("subject_id", subjects.map((s) => s.id));
    if (topicsError) return false;
    const subjectOf = new Map(topics.map((t) => [t.id as string, t.subject_id as string]));
    const keep = subjectToKeep(subjects, [...quizzes, ...reviews].map((s) => subjectOf.get(s.topicId) ?? ""));
    const { error: endError } = await admin.rpc("end_reward_days", { p_student: student_id, p_keep_subject: keep });
    return !endError;
  });
}
