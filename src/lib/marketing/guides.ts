// The public guides for parents. Each one must help a parent who never joins,
// and follow the rules in docs/MARKETING.md. Newest first.

export type Block = { h: string } | { p: string } | { list: string[] };
export type Guide = {
  slug: string; // lower case and hyphens; never change it once published
  title: string;
  description: string; // for search results: under 160 characters
  updated: string; // 2026-12-19
  body: Block[];
  // Every fact that isn't ours or common knowledge needs a source we've opened.
  sources: { label: string; url: string }[];
};

export const GUIDES: Guide[] = [
  {
    slug: "better-questions-than-hows-study-going",
    title: "Five better questions than “how’s study going?”",
    description: "“How’s study going?” gets “fine”. Five questions that tell you more about Year 11 or 12 study, and what to listen for in the answers.",
    updated: "2026-12-19",
    body: [
      { p: "Ask a teenager how study is going and you’ll usually hear “fine”. It isn’t always a brush-off. Often they don’t know either, because study can feel as if it’s working when it isn’t." },
      { p: "In one well-known experiment, university students either read a passage again and again, or read it and then tried to recall it. The re-readers felt more confident. A week later they remembered 40% of it. The students who read once and tested themselves three times remembered 61%." },
      { p: "So ask questions that show what’s there when the notes are closed. You don’t need to know the subject." },
      { h: "1. “Can you explain it to me?”" },
      { p: "Pick one thing from this week. You’re listening for a “because”. If they can say why something happens, and not only what, they probably understand it. If they get stuck, that’s useful too: now they know what to look at next." },
      { h: "2. “What did you get wrong this week?”" },
      { p: "A good answer is specific: “I keep mixing up two formulas.” If nothing went wrong, they may be practising things they already know. Say it lightly. You want mistakes to be easy to mention." },
      { h: "3. “When will you see that again?”" },
      { p: "Going over something once is rarely enough. Coming back to it a few days later, and again after that, works better than one long session. A review of ten common study methods rated only two as highly useful: testing yourself, and spreading study out over time." },
      { h: "4. “How many days did you do some this week?”" },
      { p: "Ask about days, not hours. Days are easier to count honestly, and short sessions on most days give them the gaps that help memory." },
      { h: "5. “What would make next week easier?”" },
      { p: "Sometimes the answer has nothing to do with chemistry. It might be a lift home, one less shift, or a quiet room on Tuesday. This is often the one where you can actually help." },
      { h: "How to ask without it feeling like a test" },
      { list: [
        "One question at a time, once or twice a week, is plenty.",
        "The car or the dishes works better than a sit-down talk.",
        "Thank them for an honest “not great”. It means they’ll tell you next time.",
        "If they’re worried about more than study, let the study wait. Kids Helpline is there for them on 1800 55 1800, any time, and it’s free.",
      ] },
    ],
    sources: [
      { label: "Roediger and Karpicke (2006), as described by Washington University in St. Louis", url: "https://source.washu.edu/2006/03/repeated-testtaking-better-for-retention-than-repeated-studying-research-shows/" },
      { label: "Dunlosky and others (2013), a review of ten study techniques, Association for Psychological Science", url: "https://www.psychologicalscience.org/news/releases/which-study-strategies-make-the-grade.html" },
    ],
  },
];
