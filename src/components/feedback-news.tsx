// On the home page: says when a suggestion moved or got a reply in the last few days,
// so people know their idea was heard. Shows nothing otherwise.
import Link from "next/link";
import { ANSWER_NEWS_DAYS } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";

export async function FeedbackNews({ userId }: { userId: string }) {
  const supabase = await createClient();
  const since = new Date();
  since.setDate(since.getDate() - ANSWER_NEWS_DAYS);
  const { count } = await supabase
    .from("app_feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("answered_at", since.toISOString());
  return count ? <FeedbackNewsLink count={count} /> : null;
}

export function FeedbackNewsLink({ count }: { count: number }) {
  return (
    <Link
      href="/feedback"
      className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-4 hover:bg-green-100"
    >
      <span>{count === 1 ? "There's news on your feedback" : `There's news on ${count} of your notes`}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}
