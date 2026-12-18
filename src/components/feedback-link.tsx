"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// In the header of every signed-in page (not for admins). Passes on the current page, so the form
// can start on the right part of the app.
export function FeedbackLink() {
  const path = usePathname();
  return (
    <Link
      href={path === "/feedback" ? "/feedback" : `/feedback?from=${encodeURIComponent(path)}`}
      className="text-sm text-zinc-600 hover:text-zinc-900"
    >
      Feedback
    </Link>
  );
}
