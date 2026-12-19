// Who agrees to a student using Study Club (Nimesh, 19 December 2026).
// 16 and over: the student, at their first log-in. Under 16: a parent or carer,
// recorded by the admin who adds them. We never ask for a date of birth.
export const SELF_CONSENT_FROM_YEAR = 10; // the youngest year level with 16-year-olds in it

export function canAgreeForSelf(yearLevel: number | null): boolean {
  return yearLevel !== null && yearLevel >= SELF_CONSENT_FROM_YEAR;
}

// True until a student who agrees for themself has done it. Nothing else opens before that.
export function stillHasToAgree(p: { role: string; agrees_for_self: boolean; self_agreed_at: string | null }): boolean {
  return p.role === "student" && p.agrees_for_self && !p.self_agreed_at;
}
