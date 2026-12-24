// A small symbol and a light tint for each subject, so the cards are easy to tell apart.
// Everything else stays black and white. A new subject gets the plain look until it's added here.

type Look = { tint: string; ink: string; path: string };

const PLAIN: Look = { tint: "bg-zinc-50", ink: "text-zinc-700", path: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12" }; // book

const LOOKS: Record<string, Look> = {
  // Leaf
  BIOL34: { tint: "bg-emerald-50", ink: "text-emerald-800", path: "M5 19C4 10 9 4 20 4c0 11-6 16-15 15zM5 19 14 10" },
  // Flask
  CHEM34: { tint: "bg-amber-50", ink: "text-amber-800", path: "M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10" },
  // Bar chart
  GENM34: { tint: "bg-rose-50", ink: "text-rose-800", path: "M4 20h16M7 20v-6M12 20V5M17 20v-10" },
  // Curve on axes
  METH34: { tint: "bg-sky-50", ink: "text-sky-800", path: "M4 3v17h17M6 16c3 0 4-10 7-10s3 7 7 7" },
  // Atom
  PHYS34: {
    tint: "bg-indigo-50",
    ink: "text-indigo-800",
    path: "M12 12h.01M19.07 19.07a10 4 45 0 1-14.14-14.14 10 4 45 0 1 14.14 14.14zM19.07 4.93a10 4 -45 0 1-14.14 14.14 10 4 -45 0 1 14.14-14.14z",
  },
  // The letter psi
  PSYC34: { tint: "bg-violet-50", ink: "text-violet-800", path: "M12 3v18M5 5v4a7 6 0 0 0 14 0V5" },
  // Integral sign
  SPEC34: { tint: "bg-fuchsia-50", ink: "text-fuchsia-800", path: "M16.5 4.5c-2-1.6-3.7-.4-4.1 2.5l-1.3 10c-.4 2.9-2.1 4.1-4.1 2.5" },
};

export const subjectLook = (code: string): Look => LOOKS[code] ?? PLAIN;

// The name is always written next to it, so screen readers skip the symbol.
export function SubjectSymbol({ code }: { code: string }) {
  const { ink, path } = subjectLook(code);
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`h-6 w-6 shrink-0 ${ink}`}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
