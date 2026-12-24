// What the marketing uses: the site's address, the headline test, the channels
// we count and the waitlist's choices. Rules for changing it: docs/MARKETING.md.

// The launch switch. While it's off, the front page is the plain log-in page, the
// guides and waitlist don't exist, and nothing is counted or saved. Before turning
// it on: Vercel Pro, his yes, and the database change
// 20261219120000_marketing. Steps: docs/ROADMAP.md, job 21a.
export const PUBLIC_PAGES_OPEN: boolean = true;

// The site's own address, since 24 December 2026. The old one (study-club-dun.vercel.app) still works.
export const SITE_URL = "https://thestudyclub.au";

// ONE test at a time. A new test needs a new id and start date, so old and new
// numbers never mix. The first variant is the one shown if a test is stopped.
export type Variant = { id: string; headline: string; intro: string };
export const HEADLINE_TEST: { id: string; started: string; variants: [Variant, ...Variant[]] } = {
  id: "h1",
  started: "2026-12-24",
  variants: [
    {
      id: "h1-know",
      headline: "Know how VCE® study is really going, every week",
      intro:
        "Study Club is daily practice for Year 12 subjects. Our Mentor tier will add a real person who looks at your child's week, talks it through with them, and tells you how it's going.",
    },
    {
      id: "h1-person",
      headline: "A real person checking in on your child's VCE® study, every week",
      intro:
        "Study Club is daily practice for Year 12 subjects. Our Mentor tier will add someone who has seen your child's week, sorts out what's stuck with them, and tells you how it's going.",
    },
  ],
};

// The pages we count, besides the guides (src/lib/marketing/guides.ts).
// visit = the first page of a visit, view = each page once, form_start = began the form.
export const EVENTS = ["visit", "view", "form_start"] as const;
export type MarketingEvent = (typeof EVENTS)[number];
// The students' page. Counted apart, so it never changes the parents' numbers.
export const STUDENT_PAGE = "/try";
// Guides and the students' page have no headline test.
export const NO_VARIANT = "none";

// Channels: ?from=<id> on a link. Anything else is counted as "other".
export const SOURCES = [
  "direct",
  "search",
  "guide",
  "share",
  "friend", // a student sent /try to a friend
  "facebook",
  "instagram",
  "linkedin",
  "school",
  "email",
  "google-ad",
  "facebook-ad",
  "other",
] as const;
export type Source = (typeof SOURCES)[number];

export const WAITLIST_SUBJECTS = [
  { code: "BIOL34", name: "Biology" },
  { code: "CHEM34", name: "Chemistry" },
  { code: "GENM34", name: "General Mathematics" },
  { code: "METH34", name: "Mathematical Methods" },
  { code: "PHYS34", name: "Physics" },
  { code: "PSYC34", name: "Psychology" },
  { code: "SPEC34", name: "Specialist Mathematics" },
] as const;

// The most one form can choose. The database checks this too (mentor_waitlist, join_requests).
export const MAX_SUBJECTS = 5;

export const NEEDS = [
  { id: "routine", label: "Keeping a steady routine" },
  { id: "understanding", label: "Understanding hard topics" },
  { id: "exams", label: "Exam technique" },
  { id: "motivation", label: "Motivation" },
  { id: "visibility", label: "Me knowing how it's going" },
] as const;

// What parents say they'd expect to pay. Not our prices: none are set.
export const PRICE_BANDS = [
  { id: "under-100", label: "Under $100 a month" },
  { id: "100-200", label: "$100 to $200 a month" },
  { id: "200-300", label: "$200 to $300 a month" },
  { id: "over-300", label: "Over $300 a month" },
  { id: "unsure", label: "Not sure" },
] as const;

// If the words beside the tick box change, change this too: it's saved with each sign-up.
export const CONSENT_VERSION = "2026-12-19";
// Sign-ups are deleted after this long if the Mentor tier still hasn't opened.
export const WAITLIST_MONTHS = 12;
// A sudden flood is a robot, not parents.
export const MAX_SIGNUPS_PER_DAY = 200;
