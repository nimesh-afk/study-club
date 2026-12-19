"use server";

import { checkJoinRequest } from "@/lib/invites/rules";
import { askToJoin, studentBehind } from "@/lib/invites/service";

export type JoinState = { done: boolean; message: string };

export async function join(_previous: JoinState, data: FormData): Promise<JoinState> {
  const text = (name: string) => String(data.get(name) ?? "");
  // A box people can't see. Only robots fill it in, and they're told it worked.
  if (text("website")) return { done: true, message: "" };

  const check = checkJoinRequest({
    name: text("name"),
    email: text("email"),
    year: text("year"),
    subjects: data.getAll("subject").map(String),
    agreed: data.get("agreed") === "on",
  });
  if (!check.ok) return { done: false, message: check.message };

  const invitedBy = await studentBehind(text("code"));
  if (!invitedBy) return { done: false, message: "This link doesn't work any more. Ask your friend for a new one." };
  const result = await askToJoin(invitedBy, check.request);
  if (result === "saved") return { done: true, message: "" };
  return {
    done: false,
    message: result === "full" ? "Lots of people are waiting right now. Try again in a few days." : "That didn't save. Wait a minute, then try again.",
  };
}
