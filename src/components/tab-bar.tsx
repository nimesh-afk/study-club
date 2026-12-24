"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Role } from "@/lib/auth";

type Tab = { href: string; label: string; icon: string; also?: string[] };

const HOME = "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z";
const REVIEW = "M4 8h12a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM7 4h13a1 1 0 0 1 1 1v12";
const HELP = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8v.2";
const PEOPLE = "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5M16 3.5a4 4 0 0 1 0 7M18.5 15c2.200.9 3.5 3 3.5 6";
const FLAG = "M5 21V4c4-2.5 8 2.5 14 0v10c-6 2.5-10-2.5-14 0";

const home = (href: string, ...also: string[]): Tab => ({ href, label: "Home", icon: HOME, also });
const help: Tab = { href: "/help", label: "Help", icon: HELP };
const flags: Tab = { href: "/mentor/flags", label: "Flags", icon: FLAG };

const TABS: Record<Role, Tab[]> = {
  student: [home("/student", "/student/topics", "/student/parts"), { href: "/student/review", label: "Review", icon: REVIEW }],
  parent: [home("/parent", "/progress"), help],
  tutor: [home("/tutor", "/progress"), help],
  mentor: [home("/mentor", "/progress"), flags],
  admin: [home("/mentor", "/progress"), { href: "/mentor/people", label: "People", icon: PEOPLE }, flags],
};

// The bar at the bottom of the screen on a phone. `children` is the Feedback button,
// which is the last tab here and floats in the corner on a bigger screen.
export function TabBar({ role, children }: { role: Role; children: ReactNode }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] sm:contents"
    >
      {TABS[role].map((tab) => {
        const here = path === tab.href || (tab.also ?? []).some((p) => path.startsWith(p));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={here ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium sm:hidden ${here ? "text-zinc-900" : "text-zinc-600"}`}
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6">
              <path d={tab.icon} fill="none" stroke="currentColor" strokeWidth={here ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {tab.label}
          </Link>
        );
      })}
      {children}
    </nav>
  );
}
