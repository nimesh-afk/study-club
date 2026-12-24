import Link from "next/link";
import type { ReactNode } from "react";

// "← My topics" at the top of a page: tall enough for a thumb, without pushing the page down.
export function BackLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`-mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900 ${className}`}>
      <span aria-hidden>←</span> <span>{children}</span>
    </Link>
  );
}
