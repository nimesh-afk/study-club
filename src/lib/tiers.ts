// What each tier includes (docs/ROADMAP.md, "The three tiers"). The ONLY place these
// rules live: change them here. No prices or payments yet; an admin sets the tier.
// Safety help and safety flags are the same in every tier and must never depend on this.
export const TIERS = ["free", "premium", "mentor"] as const;
export type Tier = (typeof TIERS)[number];

type Rules = {
  label: string;
  subjects: number; // how many subjects the student can be enrolled in
  aiReview: boolean; // "Check with AI" in the daily review
  teach: boolean; // "Teach this topic"
  aiCentsPerMonth: number; // US cents of AI for one student, so one can't use up everyone's
};

export const TIER_RULES: Record<Tier, Rules> = {
  // Quiz marking uses AI too: about 0.1 cents a quiz, so this is far more than anyone needs.
  free: { label: "Free", subjects: 1, aiReview: false, teach: false, aiCentsPerMonth: 50 },
  premium: { label: "Premium", subjects: Infinity, aiReview: true, teach: true, aiCentsPerMonth: 600 },
  // The same app as Premium. The weekly check-in with a person happens outside it.
  mentor: { label: "Mentor", subjects: Infinity, aiReview: true, teach: true, aiCentsPerMonth: 600 },
};

export function isTier(value: unknown): value is Tier {
  return TIERS.includes(value as Tier);
}

// Why a student on this tier can't have this many subjects, or null if it's fine.
export function subjectLimitProblem(tier: Tier, subjects: number): string | null {
  const { label, subjects: limit } = TIER_RULES[tier];
  if (subjects <= limit) return null;
  return `${label} includes ${limit} subject${limit === 1 ? "" : "s"}. Choose ${limit === 1 ? "one" : "fewer"}, or change the tier first.`;
}
