"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FIGURE_BUCKET, isFigurePathFor } from "@/lib/figures";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type FigureState = { message: string; isError: boolean };

// After the mentor's browser has uploaded the image to the private "figures"
// bucket, record it on the question (and remove the old image, if any).
// Uses the mentor's own session: RLS lets mentors update questions and the bucket.
export async function recordFigure(questionId: string, path: string): Promise<FigureState> {
  await requireRole(["mentor", "admin"]);
  if (!UUID.test(questionId) || !isFigurePathFor(questionId, path))
    return { message: "That upload doesn't belong to this question.", isError: true };
  const supabase = await createClient();

  const [folder, file] = path.split("/");
  const { data: listed } = await supabase.storage.from(FIGURE_BUCKET).list(folder, { search: file });
  if (!listed?.some((o) => o.name === file)) return { message: "The upload didn't arrive. Please try again.", isError: true };

  const { data: before } = await supabase.from("questions").select("figure_path").eq("id", questionId).maybeSingle();
  const { data, error } = await supabase
    .from("questions")
    .update({ figure_path: path, needs_figure: true })
    .eq("id", questionId)
    .select("id");
  if (error || !data?.length) return { message: "Couldn't save the figure.", isError: true };

  if (before?.figure_path && before.figure_path !== path)
    await supabase.storage.from(FIGURE_BUCKET).remove([before.figure_path as string]);
  revalidatePath(`/mentor/questions/${questionId}`);
  revalidatePath("/mentor/questions");
  return { message: "Figure saved. Students now see it with this question.", isError: false };
}

// Removes the figure. The question still "needs a figure", so students stop
// getting it until a new one is added (or the mentor unticks "needs a figure").
export async function removeFigure(formData: FormData): Promise<void> {
  await requireRole(["mentor", "admin"]);
  const questionId = String(formData.get("id") ?? "");
  if (!UUID.test(questionId)) return;
  const supabase = await createClient();
  const { data: before } = await supabase.from("questions").select("figure_path").eq("id", questionId).maybeSingle();
  if (!before?.figure_path) return;
  await supabase.from("questions").update({ figure_path: null }).eq("id", questionId);
  await supabase.storage.from(FIGURE_BUCKET).remove([before.figure_path as string]);
  revalidatePath(`/mentor/questions/${questionId}`);
  revalidatePath("/mentor/questions");
}
