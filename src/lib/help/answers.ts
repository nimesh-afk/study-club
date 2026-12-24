// The help centre's answers (/help). Facts here must match how the app works: when a rule
// changes, change its answer in the same pull request. docs/SUPPORT.md says how emails are handled.
import { GRACE_DAYS, price } from "../billing/rules.ts";
import { SESSION_SIZE } from "../srs/config.ts";
import { INVITE_REWARDS, MAX_REWARDS_PER_YEAR, REWARDS, REWARD_DAYS, STUDY_DAYS_NEEDED } from "../invites/rewards.ts";
import { REQUEST_DAYS } from "../invites/rules.ts";

export const GROUPS = ["Logging in", "Studying", "For parents", "Plans and payments", "Privacy and accounts"] as const;
export type Group = (typeof GROUPS)[number];

export type Answer = {
  id: string; // also the link: /help#id. Emails link to these, so don't rename one.
  group: Group;
  question: string;
  answer: string[]; // paragraphs
  words: string; // other words people might search for
  link?: { href: string; label: string };
};

export const ANSWERS: Answer[] = [
  {
    id: "no-code",
    group: "Logging in",
    question: "My log-in code hasn't arrived",
    answer: [
      "It can take a minute. Look in your spam or junk folder, and search your email for “Study Club”.",
      "Check that you typed the same email address Study Club was set up with. For privacy, the log-in page looks the same even if an address has no account.",
      "Some school email systems block outside mail. If yours does, email us and ask about moving to a different address.",
    ],
    words: "email login sign in otp spam junk not received",
  },
  {
    id: "code-wrong",
    group: "Logging in",
    question: "My code doesn't work",
    answer: [
      "Codes expire, and only the newest one works. Press “Send a new code” and use the latest email.",
      "If you see “Too many attempts”, wait a few minutes and try again.",
      "There's no password to remember or reset. Never send your code to anyone. We won't ask for it.",
    ],
    words: "password reset expired invalid login attempts forgot",
  },
  {
    id: "join",
    group: "Logging in",
    question: "How do I join?",
    answer: [
      "Study Club is invite-only. A student can send a friend their own link, and the friend asks to join from there. A person says yes to each request, so it can take a day or two.",
      `Students need to be 16 or over to ask for themselves. If you're younger, a parent or carer needs to agree first, so ask them to email us. Requests nobody answers are deleted after ${REQUEST_DAYS} days.`,
    ],
    words: "sign up register account invite friend new age under 16",
  },
  ...(INVITE_REWARDS
    ? [
        {
          id: "invite-reward",
          group: "Logging in" as const,
          question: "What do I get for inviting a friend?",
          answer: [
            `Your friend gets ${REWARD_DAYS} days of every subject and the AI checks from the day they start. Then they move to Free and keep their progress.`,
            `You get ${REWARDS.study.days} free days if they study on ${STUDY_DAYS_NEEDED} different days in those ${REWARD_DAYS}, and ${REWARDS.paid.days} more if they go on to pay for Premium, once Premium is on sale. If someone pays for your plan, ${price(REWARDS.study.creditCents)} or ${price(REWARDS.paid.creditCents)} comes off the next bill instead. Your friend never has to pay.`,
            `It's added overnight, up to ${MAX_REWARDS_PER_YEAR} rewards a year, for students of any age. When the days end, you keep the subject you've studied most, and all your progress.`,
          ],
          words: "referral refer reward invite friend free days premium ended subjects gone",
        },
      ]
    : []),
  {
    id: "quiz-pass",
    group: "Studying",
    question: "Why do I need 100% to pass a quiz?",
    answer: [
      "The quiz checks the core of a topic before you move on to reviewing it. You can try again straight away, as many times as you like, and you'll get a new mix of questions.",
      "Questions you get wrong go into your daily review, so you'll see them again until you know them.",
    ],
    words: "checkpoint fail failed retry score mark",
  },
  {
    id: "review",
    group: "Studying",
    question: "How does the daily review work?",
    answer: [
      `Each subject has its own review, in sessions of ${SESSION_SIZE} questions. Do as many sessions as you like.`,
      "A question you get right waits longer before it comes back. One you miss comes back soon.",
      "Missing a day doesn't reset anything.",
    ],
    words: "spaced repetition cards flashcards again hard good easy streak",
  },
  {
    id: "wrong-question",
    group: "Studying",
    question: "A question or its answer looks wrong",
    answer: [
      "Tap the flag in the corner of the question and choose a reason. A person checks it, and the decision shows under “Your feedback” at the bottom of your home page.",
      "Flagging doesn't change your score.",
    ],
    words: "mistake error incorrect report flag marking",
  },
  {
    id: "ai-marking",
    group: "Studying",
    question: "Who marks my answers?",
    answer: [
      "The app marks multiple-choice and number answers. An AI, not a person, marks short written answers in quizzes. It can be wrong, so flag the question if a mark looks unfair.",
      "In the daily review you compare your written answer with a model answer and rate it yourself.",
    ],
    words: "artificial intelligence claude marked unfair teacher",
  },
  {
    id: "subjects",
    group: "Studying",
    question: "A subject is missing or wrong",
    answer: ["Email us from the address you log in with and tell us which subject to add or take away. Your progress is kept either way."],
    words: "change add remove chemistry biology psychology methods general maths",
  },
  {
    id: "not-working",
    group: "Studying",
    question: "Something isn't working",
    answer: [
      "Refresh the page first, then try signing out and back in.",
      "If it's still broken, press Feedback on that page and tap the thing that's wrong. If you can't log in, email us and say what device you're on and what you saw.",
    ],
    words: "bug broken error crash blank loading slow freeze",
  },
  {
    id: "parent-sees",
    group: "For parents",
    question: "What can parents see?",
    answer: [
      "A summary of progress: days studied, quizzes passed, questions reviewed and topics that need practice.",
      "Parents don't see answers, failed tries, notes or ratings. That lets students make mistakes while they learn.",
    ],
    words: "mum dad carer dashboard view child progress report",
    link: { href: "/privacy", label: "Who can see what" },
  },
  {
    id: "parent-link",
    group: "For parents",
    question: "My child isn't on my parent page",
    answer: ["Your accounts need to be linked. Email us from the address you log in with. We'll check with the student or the adult who set up their account before we link you."],
    words: "link connect add missing son daughter",
  },
  {
    id: "premium",
    group: "Plans and payments",
    question: "What does Premium cost, and who can pay?",
    answer: [
      `${price()} a month for each student, including GST, for every subject we cover. It renews each month until it's cancelled.`,
      "A linked parent can pay, or a student of 16 or over who agreed to join for themself. Payments go through Stripe, and we never see card numbers. Please don't email us card details.",
    ],
    words: "price pricing subscription buy upgrade card stripe gst free",
    link: { href: "/refunds", label: "Premium, cancelling and refunds" },
  },
  {
    id: "cancel",
    group: "Plans and payments",
    question: "How do I cancel Premium?",
    answer: ["Whoever pays can cancel on the plan page at any time, with no fee. Premium stays on until the end of the month that's paid for, then the account moves to Free. Progress is kept."],
    words: "stop end subscription unsubscribe",
    link: { href: "/refunds", label: "Premium, cancelling and refunds" },
  },
  {
    id: "refund",
    group: "Plans and payments",
    question: "Can I get a refund?",
    answer: [
      "Yes, if we charged you by mistake, or if something is wrong with Premium and we can't fix it. We don't refund a month that's already started because of a change of mind. Your rights under Australian Consumer Law always apply.",
      "Email us from the address you log in with and say what happened.",
    ],
    words: "money back charged twice wrong charge",
    link: { href: "/refunds", label: "The full refund rules" },
  },
  {
    id: "payment-failed",
    group: "Plans and payments",
    question: "My payment didn't go through",
    answer: [`Check your card on the plan page. Premium stays on for ${GRACE_DAYS} days while the card is tried again. After that the account moves to Free until a payment goes through. Progress is kept.`],
    words: "declined card expired failed update",
  },
  {
    id: "change-email",
    group: "Privacy and accounts",
    question: "Can I change my email address?",
    answer: ["Yes. Email us from your current address and tell us the new one. If you've lost access to the old address, say so, and we'll check it's really you first."],
    words: "update account details name year level",
  },
  {
    id: "download-delete",
    group: "Privacy and accounts",
    question: "How do I download or delete our information?",
    answer: [
      "Parents can download their child's information, and ask for the account to be deleted, at the bottom of the parent page.",
      "Students can ask by emailing us from the address they log in with. A deleted account can't be brought back, so a person checks each request first.",
    ],
    words: "remove erase close account data copy export privacy",
    link: { href: "/privacy", label: "Privacy and safety" },
  },
];

const plain = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9$%]+/g, " ").trim();
const SMALL = new Set("a an and are can cant do does dont how i im is isnt it its my of or the to we what when where who why with you your".split(" "));

// The answers that match what someone typed, best first. Everything if they typed nothing useful.
export function findAnswers(query: string, answers: Answer[] = ANSWERS): Answer[] {
  const terms = plain(query).split(" ").filter((w) => w && !SMALL.has(w));
  if (terms.length === 0) return plain(query) ? [] : answers;
  return answers
    .map((a) => {
      const top = ` ${plain(`${a.question} ${a.words}`)}`;
      const body = ` ${plain(a.answer.join(" "))}`;
      // Matches from the start of a word, so "pay" finds "payment" but "age" doesn't find "page".
      const score = terms.reduce((n, t) => n + (top.includes(` ${t}`) ? 3 : body.includes(` ${t}`) ? 1 : 0), 0);
      return { a, score };
    })
    .filter((r) => r.score > 0)
    .sort((x, y) => y.score - x.score)
    .map((r) => r.a);
}
