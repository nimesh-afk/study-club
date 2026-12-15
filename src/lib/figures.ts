// Question figures (CLAUDE.md 5.3): images in the private "figures" bucket.
// Students get a short-lived signed link, made by server code, only for the
// question they are being shown.
import type { createAdminClient } from "@/lib/supabase/admin";

export const FIGURE_BUCKET = "figures";
// Long enough to answer a checkpoint quiz; short enough not to be shared around.
const SIGNED_SECONDS = 60 * 60;

type Admin = ReturnType<typeof createAdminClient>;

// Signed links for many figure paths at once (null paths are skipped).
export async function signedFigureUrls(admin: Admin, paths: (string | null)[]): Promise<Map<string, string>> {
  const wanted = [...new Set(paths.filter((p): p is string => !!p))];
  const out = new Map<string, string>();
  if (wanted.length === 0) return out;
  const { data } = await admin.storage.from(FIGURE_BUCKET).createSignedUrls(wanted, SIGNED_SECONDS);
  for (const item of data ?? []) if (item.path && item.signedUrl) out.set(item.path, item.signedUrl);
  return out;
}

// A figure path a mentor's upload may record: "<question id>/<uuid>.<ext>".
export function isFigurePathFor(questionId: string, path: string): boolean {
  const match = path.match(/^([0-9a-f-]{36})\/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$/i);
  return !!match && match[1].toLowerCase() === questionId.toLowerCase();
}

// Questions students can get: no figure needed, or the figure has been added.
export const HAS_FIGURE_IF_NEEDED = "needs_figure.eq.false,figure_path.not.is.null";
