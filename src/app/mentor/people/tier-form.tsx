"use client";

import { useActionState } from "react";
import { TIERS, TIER_RULES, type Tier } from "@/lib/tiers";
import { updateTier, type InviteState } from "./actions";

const initialState: InviteState = { message: "", isError: false };

// Changes a student's tier, and shows how much AI they've used this month.
export function TierForm({ studentId, tier, aiCents }: { studentId: string; tier: Tier; aiCents: number }) {
  const [state, formAction, pending] = useActionState(updateTier, initialState);
  const dollars = (cents: number) => `US$${(cents / 100).toFixed(2)}`;
  return (
    <div className="mt-2 text-sm">
      {/* key: show the saved tier again after saving. */}
      <form key={tier} action={formAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="student_id" value={studentId} />
        <label className="flex items-center gap-2">
          Tier
          <select name="tier" defaultValue={tier} className="rounded-lg border border-zinc-300 px-2 py-1.5 text-base">
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {TIER_RULES[t].label}
              </option>
            ))}
          </select>
        </label>
        <button disabled={pending} className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium disabled:opacity-50">
          {pending ? "Saving…" : "Save tier"}
        </button>
      </form>
      <p className="mt-1 text-zinc-600">
        AI this month: {dollars(aiCents)} of {dollars(TIER_RULES[tier].aiCentsPerMonth)}
      </p>
      {state.message && (
        <p aria-live="polite" className={`mt-1 ${state.isError ? "text-red-700" : "text-green-800"}`}>
          {state.message}
        </p>
      )}
    </div>
  );
}
