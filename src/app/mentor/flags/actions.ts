"use server";

import { requireRole } from "@/lib/auth";
import { FLAG_NOTE_MAX, isId } from "@/lib/flags/rules";
import { createClient } from "@/lib/supabase/server";

// Records the decision on the flags that were on screen (a newer one stays open).
// The mentor's own session (RLS: only their linked students' flags).
export async function decideFlags(flagIds: string[], fixed: boolean, reply: string): Promise<boolean> {
  await requireRole(["mentor", "admin"]);
  const text = String(reply ?? "").trim();
  if (!Array.isArray(flagIds) || flagIds.length === 0 || flagIds.length > 200 || !flagIds.every(isId) || text.length > FLAG_NOTE_MAX)
    return false;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_flags")
    .update({ status: fixed === true ? "fixed" : "no_change", reply: text || null, resolved_at: new Date().toISOString() })
    .in("id", flagIds)
    .eq("status", "open")
    .select("id");
  return !error && data.length > 0;
}
