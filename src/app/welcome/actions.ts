"use server";

import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { stillHasToAgree } from "@/lib/consent";
import { createAdminClient } from "@/lib/supabase/admin";

export type AgreeState = { message: string };

// The student agrees for themself. Only ever changes their own account.
export async function agree(_previous: AgreeState, data: FormData): Promise<AgreeState> {
  const { userId, profile } = await getCurrentProfile();
  if (!userId || !profile) redirect("/login");
  if (stillHasToAgree(profile)) {
    if (data.get("sixteen") !== "yes") return { message: "Tick the box if you're 16 or over. If you're not, a parent or carer has to agree first." };
    const { error } = await createAdminClient()
      .from("profiles")
      .update({ self_agreed_at: new Date().toISOString() })
      .eq("id", profile.id)
      .eq("agrees_for_self", true)
      .is("self_agreed_at", null);
    if (error) return { message: "That didn't save. Please try again." };
  }
  redirect("/student");
}
