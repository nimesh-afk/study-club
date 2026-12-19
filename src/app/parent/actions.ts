"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Asks for a child's account to be deleted, or takes that back. Nothing is deleted here:
// the admin does it. The parent's own session (RLS: their own children only).
export async function setDeletionRequest(_previous: string, formData: FormData): Promise<string> {
  const profile = await requireRole(["parent"]);
  const studentId = String(formData.get("student_id") ?? "");
  const ask = formData.get("ask") === "yes";
  if (!UUID.test(studentId)) return "Student not found.";
  const supabase = await createClient();
  const { error } = ask
    ? await supabase.from("deletion_requests").insert({ student_id: studentId, requested_by: profile.id })
    : await supabase.from("deletion_requests").delete().eq("student_id", studentId);
  // 23505: already asked (perhaps by the other parent), so there's nothing more to do.
  if (error && error.code !== "23505") return "That didn't save. Please try again.";
  revalidatePath("/parent");
  return "";
}
