"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { joinMentorWaitlist } from "@/app/waitlist/actions";
import { NEEDS, PRICE_BANDS, WAITLIST_SUBJECTS } from "@/lib/marketing/config";
import { count, readVisit, saveVisit } from "./visit";

const field =
  "mt-1 block min-h-12 w-full border border-[#8ea6cc] bg-white px-3 text-base outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";
const chip =
  "flex min-h-12 cursor-pointer items-center gap-2.5 border border-[#8ea6cc] bg-white px-4 has-checked:border-[#1d3c9e] has-checked:bg-[#eaf1fb] has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#1d3c9e]";

export function WaitlistForm({ variant }: { variant: string }) {
  const [state, action, busy] = useActionState(joinMentorWaitlist, { done: false, message: "" });
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.done) thanks.current?.focus();
  }, [state.done]);

  function started() {
    const { visit } = readVisit();
    if (visit.started) return;
    saveVisit({ ...visit, started: true });
    count("form_start", "/", variant, visit.source);
  }

  if (state.done)
    return (
      <div ref={thanks} tabIndex={-1} className="border-l-4 border-[#1f7a4d] bg-white p-5 outline-none">
        <p className="text-xl font-semibold">You&apos;re on the waitlist</p>
        <p className="mt-2">
          We&apos;ll email you when mentor places open, with the price, before anything starts. You don&apos;t owe us anything, and you
          can{" "}
          <a href="/waitlist/leave" className="underline underline-offset-4">
            leave the list
          </a>{" "}
          whenever you like.
        </p>
      </div>
    );

  return (
    <form
      // Submitted by hand (not action=) so React doesn't clear the answers if something needs fixing.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const { visit } = readVisit();
        data.set("source", visit.source);
        data.set("first_page", visit.firstPage);
        startTransition(() => action(data));
      }}
      onFocus={started}
      className="flex flex-col gap-6"
    >
      <input type="hidden" name="variant" value={variant} />
      <div className="hidden" aria-hidden>
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="font-medium">
        Your email
        <input type="email" name="email" required autoComplete="email" maxLength={200} className={field} />
      </label>

      <fieldset>
        <legend className="font-medium">Your child&apos;s year level in 2027</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {[10, 11, 12].map((year) => (
            <label key={year} className={chip}>
              <input type="radio" name="year" value={year} required className="h-4 w-4 accent-[#1d3c9e]" />
              Year {year}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-medium">Subjects they&apos;d want help with</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {WAITLIST_SUBJECTS.map((s) => (
            <label key={s.code} className={chip}>
              <input type="checkbox" name="subject" value={s.code} className="h-4 w-4 accent-[#1d3c9e]" />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="font-medium">
          What would help most? <span className="font-normal text-[#5a6780]">(optional)</span>
          <select name="need" defaultValue="" className={field}>
            <option value="">Choose one</option>
            {NEEDS.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
        <label className="font-medium">
          What would you expect to pay? <span className="font-normal text-[#5a6780]">(optional)</span>
          <select name="price" defaultValue="" className={field}>
            <option value="">Choose one</option>
            {PRICE_BANDS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex gap-3">
        <input type="checkbox" name="agreed" className="mt-1 h-5 w-5 shrink-0 accent-[#1d3c9e]" />
        <span>I&apos;m the parent or carer, I&apos;m over 18, and you can email me about Study Club&apos;s Mentor tier.</span>
      </label>

      <div>
        <button
          disabled={busy}
          className="min-h-12 bg-[#1d3c9e] px-6 font-semibold text-white outline-offset-2 hover:bg-[#162f7d] focus-visible:outline-2 focus-visible:outline-[#1d3c9e] disabled:opacity-60"
        >
          {busy ? "Joining the waitlist…" : "Join the mentor waitlist"}
        </button>
        {state.message && !busy && (
          <p role="alert" className="mt-3 font-medium text-[#b3222f]">
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
