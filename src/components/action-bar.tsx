import type { ReactNode } from "react";

// The page's main buttons. On a phone they stay at the bottom of the screen, where a thumb
// reaches, while the question scrolls behind them. On a bigger screen they sit in the page.
// Only on "focus" pages (SignedInShell), which have no tab bar at the bottom.
export function ActionBar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`sticky bottom-0 z-30 -mx-4 border-t border-zinc-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:border-0 sm:p-0 ${className}`}
    >
      {children}
    </div>
  );
}

// Buttons for the bar: side by side and filling it on a phone, their own width on a bigger screen.
export const barButton =
  "flex min-h-12 flex-1 items-center justify-center rounded-lg px-4 text-center font-medium disabled:opacity-50 sm:flex-none";
export const barPrimary = `${barButton} bg-zinc-900 text-white`;
export const barPlain = `${barButton} border border-zinc-300 bg-white`;
