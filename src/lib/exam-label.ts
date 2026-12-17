// The label on a VCAA past exam question, made from questions.source_ref:
// "VCAA 2024 NHT Exam 2 Section A Q5" → "VCAA 2024 NHT Exam 2 · Section A Q5".
// Null for every other question: one "modelled on" a textbook isn't a VCAA question.
export function examLabel(sourceRef: string | null | undefined): string | null {
  const ref = sourceRef?.trim() ?? "";
  if (!/^VCAA\b/.test(ref)) return null;
  const parts = ref.match(/^(VCAA \d{4}(?: NHT)?(?: Exam \d)?) (.+)$/);
  return parts ? `${parts[1]} · ${parts[2]}` : ref;
}
