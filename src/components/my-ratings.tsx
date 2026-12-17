import { ImprovementText } from "@/components/improvement-text";
import { RatingChange } from "@/components/rating-change";
import { STUDENT_MIN_TRIES, type StudentRating } from "@/lib/ratings/ratings";
import type { Improvement } from "@/lib/ratings/improvement";

// A student's own rating in each subject. Never shows, or hints at, how anyone
// else is going (CLAUDE.md 9: the ranking is for mentors only).
export function MyRatings({
  ratings,
}: {
  ratings: { subjectId: string; name: string; rating: StudentRating | null; improvement: Improvement | null }[];
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 font-semibold">My rating</h2>
      <ul className="flex flex-col gap-2">
        {ratings.map(({ subjectId, name, rating, improvement }) => (
          <li key={subjectId} className="rounded-xl border border-zinc-200 p-4">
            <p className="text-sm text-zinc-600">{name}</p>
            {rating?.settled ? (
              <p className="mt-1">
                <span className="text-2xl font-semibold">{rating.rating}</span>{" "}
                <span className="text-sm text-zinc-600">
                  <RatingChange change={rating.change} />
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm">
                Your rating appears after {STUDENT_MIN_TRIES} new questions. So far: {rating?.tries ?? 0}.
              </p>
            )}
            <p className="mt-2 text-sm text-zinc-600">
              <ImprovementText improvement={improvement} />
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-zinc-600">
        Everyone starts at 1000. It goes up when you get a question right the first time you see it, and harder questions
        count for more. Written answers you mark yourself don&apos;t count, and neither does your speed. Only you, your mentors and the club admin can see it.
      </p>
    </section>
  );
}
