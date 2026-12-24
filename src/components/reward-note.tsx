import Link from "next/link";
import { showDate } from "@/lib/dates";

// Shown on the student's home page while they have everything because of an invite, so the end
// is never a surprise. No price and nothing to buy: students see no adverts for plans.
export function RewardNote({ until }: { until: string }) {
  return (
    <p className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 sm:p-4">
      <strong>You have every subject and the AI checks until {showDate(until)}.</strong>
      <span className="mt-1 block text-sm text-zinc-700">
        After that you keep the subject you&apos;ve studied most, and all your progress is saved.{" "}
        <Link href="/student/invite#subjects" className="inline-flex min-h-11 items-center underline">
          Choose your subjects
        </Link>
      </span>
    </p>
  );
}
