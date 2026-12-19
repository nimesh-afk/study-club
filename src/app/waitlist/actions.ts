"use server";

import { HEADLINE_TEST, SOURCES, type Source } from "@/lib/marketing/config";
import { checkWaitlistEntry } from "@/lib/marketing/rules";
import { joinWaitlist, leaveWaitlist } from "@/lib/marketing/service";

export type FormState = { done: boolean; message: string };
const TRY_AGAIN = "That didn't save. Wait a minute, then try again.";

export async function joinMentorWaitlist(_previous: FormState, data: FormData): Promise<FormState> {
  const text = (name: string) => String(data.get(name) ?? "");
  // A box people can't see. Only robots fill it in, and they're told it worked.
  if (text("website")) return { done: true, message: "" };

  const check = checkWaitlistEntry({
    email: text("email"),
    year: text("year"),
    subjects: data.getAll("subject").map(String),
    need: text("need"),
    price: text("price"),
    agreed: data.get("agreed") === "on",
  });
  if (!check.ok) return { done: false, message: check.message };

  const saved = await joinWaitlist(check.entry, {
    variant: HEADLINE_TEST.variants.find((v) => v.id === text("variant"))?.id ?? "unknown",
    source: (SOURCES.find((s) => s === text("source")) ?? "other") as Source,
    firstPage: /^\/[a-z0-9/-]{0,99}$/.test(text("first_page")) ? text("first_page") : "/",
  });
  return saved ? { done: true, message: "" } : { done: false, message: TRY_AGAIN };
}

export async function leaveMentorWaitlist(_previous: FormState, data: FormData): Promise<FormState> {
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@") || email.length > 200) return { done: false, message: "Enter the email address you joined with." };
  return (await leaveWaitlist(email)) ? { done: true, message: "" } : { done: false, message: TRY_AGAIN };
}
