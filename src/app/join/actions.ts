"use server";

import { JOINING_OPEN, checkJoinRequest, subjectsOnJoining } from "@/lib/invites/rules";
import { startJoining, studentBehind } from "@/lib/invites/service";

// email is set once a code is on its way.
export type JoinState = { email: string; message: string };

export async function join(_previous: JoinState, data: FormData): Promise<JoinState> {
  const text = (name: string) => String(data.get(name) ?? "");
  const problem = (message: string): JoinState => ({ email: "", message });
  // A box people can't see. Only robots fill it in, and they're told it worked.
  if (text("website")) return { email: text("email").slice(0, 200), message: "" };
  if (!JOINING_OPEN) return problem("Study Club isn't taking new students right now.");

  const code = text("code");
  const invitedBy = code ? await studentBehind(code) : null;
  if (code && !invitedBy) return problem("This link doesn't work any more. Ask your friend for a new one.");

  const check = checkJoinRequest(
    {
      name: text("name"),
      email: text("email"),
      year: text("year"),
      subjects: data.getAll("subject").map(String),
      agreed: data.get("agreed") === "on",
    },
    subjectsOnJoining(invitedBy !== null),
  );
  if (!check.ok) return problem(check.message);

  const result = await startJoining(check.request, invitedBy);
  if (result === "full") return problem("Lots of people are joining right now. Try again in an hour or two.");
  if (result === "failed") return problem("That didn't work. Wait a minute, then try again.");
  return { email: check.request.email, message: "" };
}
