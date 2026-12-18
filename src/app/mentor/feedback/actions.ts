"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { REPLY_MAX_CHARS, isStatus } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Saves the answer to a suggestion. Returns a message for the admin.
export async function answerFeedback(_previous: string, formData: FormData): Promise<string> {
  await requireRole(["admin"]);
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const reply = String(formData.get("reply") ?? "").trim();
  if (!UUID.test(id) || !isStatus(status)) return "Please choose a status.";
  if (reply.length > REPLY_MAX_CHARS) return `Please keep the reply under ${REPLY_MAX_CHARS} characters.`;

  // The admin's own session (RLS: only admins can answer).
  const supabase = await createClient();
  const answered = status !== "new" || reply !== "";
  const { data, error } = await supabase
    .from("app_feedback")
    .update({ status, reply: reply || null, answered_at: answered ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) return "It didn't save. Please try again.";
  revalidatePath("/mentor/feedback");
  return "Saved. They can see it now.";
}
