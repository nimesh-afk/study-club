// The parts map (heat map): one row per topic, one square per part, coloured by how the
// student is going on that part's questions. Shared by the student's page and the page parents
// and mentors see, so it holds only what a parent may see: counts, never answers.
// No browser code: tapping a square opens the same page with that part picked.
import Link from "next/link";
import type { MapPart, MapTopic } from "@/lib/parts/service";
import { ENOUGH_FOR_COLOUR, GREEN_FROM, RED_BELOW, type PartLevel } from "@/lib/parts/rules";

const LOOK: Record<PartLevel, { box: string; label: string }> = {
  untried: { box: "border border-zinc-300 bg-white text-zinc-500", label: "Not tried yet" },
  few: { box: "border border-dashed border-zinc-400 bg-zinc-100 text-zinc-700", label: "Not enough answers yet" },
  red: { box: "bg-red-600 text-white", label: "Needs work" },
  amber: { box: "bg-amber-300 text-zinc-900", label: "Getting there" },
  green: { box: "bg-green-700 text-white", label: "Strong" },
};

function partNumber(code: string): string {
  return code.split(".").pop() ?? code;
}

function scoreText(part: MapPart): string {
  const { tried, right } = part.score;
  if (tried === 0) return "No questions answered yet.";
  return `${right} of ${tried} question${tried === 1 ? "" : "s"} right, counting each question's latest answer.`;
}

export function PartsMap({
  topics,
  selectedId,
  hrefFor,
  practiceHref,
}: {
  topics: MapTopic[];
  selectedId: string | null;
  hrefFor: (partId: string) => string; // the same page with this part picked
  practiceHref?: (part: MapPart) => string | null; // students only
}) {
  const all = topics.flatMap((t) => t.parts.map((p) => ({ topic: t, part: p })));
  const picked = all.find((x) => x.part.id === selectedId);
  const counts = (level: PartLevel) => all.filter((x) => x.part.level === level).length;

  return (
    <div>
      <p className="mt-2 text-sm text-zinc-600">
        {all.length} parts · {counts("green")} strong · {counts("amber")} getting there · {counts("red")} need work ·{" "}
        {counts("untried") + counts("few")} not enough answers yet
      </p>

      {picked && (
        <section id="part" className="mt-4 scroll-mt-4 rounded-xl border border-zinc-300 p-4">
          <p className="text-sm text-zinc-600">
            {picked.topic.title} · part {partNumber(picked.part.code)}
          </p>
          <h2 className="font-semibold">{picked.part.title}</h2>
          <p className="mt-1">{picked.part.description}</p>
          <p className="mt-2 text-sm">
            <span className={`mr-2 inline-block rounded px-2 py-0.5 text-xs font-medium ${LOOK[picked.part.level].box}`}>
              {LOOK[picked.part.level].label}
            </span>
            {scoreText(picked.part)}
          </p>
          {practiceHref &&
            (() => {
              const href = practiceHref(picked.part);
              return href ? (
                <Link href={href} className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-zinc-900 px-4 font-medium text-white sm:inline-flex">
                  Practise this part
                </Link>
              ) : (
                <p className="mt-2 text-sm text-zinc-600">Pass this topic&apos;s quiz first, then you can practise its parts.</p>
              );
            })()}
        </section>
      )}

      <div className="mt-4 flex flex-col gap-3">
        {topics.map((topic) => (
          <section key={topic.id}>
            <h3 className="text-sm font-medium">{topic.title}</h3>
            <ul className="mt-1 grid max-w-md grid-cols-7 gap-1.5">
              {topic.parts.map((part) => (
                <li key={part.id}>
                  <Link
                    href={`${hrefFor(part.id)}#part`}
                    aria-label={`${part.title}: ${LOOK[part.level].label}. ${scoreText(part)}`}
                    aria-current={part.id === selectedId ? "true" : undefined}
                    className={`flex h-11 items-center justify-center rounded-md text-sm font-semibold ${LOOK[part.level].box} ${
                      part.id === selectedId ? "ring-2 ring-zinc-900 ring-offset-2" : ""
                    }`}
                  >
                    {partNumber(part.code)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-700">
        {(["green", "amber", "red", "few", "untried"] as PartLevel[]).map((level) => (
          <li key={level} className="flex items-center gap-1.5">
            <span className={`inline-block h-4 w-4 rounded ${LOOK[level].box}`} aria-hidden />
            {LOOK[level].label}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-zinc-600">
        Strong means {GREEN_FROM}% or more of a part&apos;s questions right, and needs work means under {RED_BELOW}%. A part
        gets a colour once {ENOUGH_FOR_COLOUR} of its questions have been answered. Each question counts once, by its latest
        answer in a quiz or daily review, so fixing a mistake turns a part greener.
      </p>
    </div>
  );
}
