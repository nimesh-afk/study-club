"use server";

import { requireRole } from "@/lib/auth";
import { REPLY_MAX_CHARS, isStatus } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Moves a suggestion on the board and saves the reply. True if it was saved.
export async function updateFeedback(id: string, status: string, reply: string): Promise<boolean> {
  await requireRole(["admin"]);
  const text = String(reply ?? "").trim();
  if (!UUID.test(id) || !isStatus(status) || text.length > REPLY_MAX_CHARS) return false;
  // The admin's own session (RLS: only admins can answer). Back to "new" with no reply: no news for the sender.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_feedback")
    .update({ status, reply: text || null, answered_at: status === "new" && !text ? null : new Date().toISOString() })
    .eq("id", id)
    .select("id");
  return !error && data.length > 0;
}
