// Shows which VCAA exam a question is from. Shows nothing for other questions.
export function ExamLabel({ label }: { label: string | null }) {
  if (!label) return null;
  return (
    <p className="mb-2 w-fit rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">{label}</p>
  );
}
