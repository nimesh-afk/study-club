# Marketing: one number, and the rules for getting there

**First (Nimesh, 19 December 2026): students who practised on 3 or more days this week.** They come from friends inviting friends, never from ads. First target: 20 by the end of Term 1.
**Second: parents joining the Mentor tier waitlist.** Visits, likes and articles only matter if they lead to one of these two.
Nimesh reviews once a day. AI does the work in between, inside the rules here.

## What's built
| Part | Where |
|---|---|
| Landing page with the waitlist form | `/` when signed out, `src/components/landing/` |
| Students' page, passed on by word of mouth | `/try`, `src/components/landing/student-page.tsx`, questions in `src/lib/marketing/try-questions.ts` |
| Guides for parents | `/guides`, written in `src/lib/marketing/guides.ts` |
| Headline test, channels, form choices | `src/lib/marketing/config.ts` |
| When a test has a winner | `testVerdict` in `src/lib/marketing/rules.ts` |
| Results, for admins | `/mentor/marketing` |
| Leaving the list | `/waitlist/leave` |

Links we hand out carry a label, such as `/?from=school`, so we know which channel brought someone.

**Open since 24 December 2026** (Nimesh's yes, #114). `PUBLIC_PAGES_OPEN` in `src/lib/marketing/config.ts` closes them again. What is live and what still needs a yes: `docs/LANDING-LAUNCH.md`. The nightly run, ready to set up: `docs/MARKETING-RUN.md`.

## Who decides what
**AI may do alone**, once lint, tests and the build pass, and then report it:
- start or stop a headline test, and keep the winner;
- write, publish and improve guides on our own site;
- fix small faults on the public pages.

**Waits for Nimesh's yes:**
- any money: ads, tools, domains. The limit for marketing is **A$150 a month**, on top of the app's A$100;
- anything outside our own site: posts, messages, emails, listings, contacting schools or groups. AI drafts, Nimesh sends;
- the words in "Who's behind it", and anything else that speaks as Nimesh;
- what the form asks, the privacy page, prices, dates, and what a tier includes;
- new kinds of claims.

## Rules for every public word
1. **True today.** Say "will" or "we're planning" for anything that isn't running. The Mentor tier isn't open yet.
2. **No promises about marks,** scores or the ATAR. We have no results to show yet.
3. **No made-up people as real ones.** No testimonials, reviews, ratings or user numbers unless they're real and the person agreed. An example student is labelled as an example.
4. **No pressure:** no countdowns, "only 3 places", or playing on fear about Year 12.
5. **Students hear about it from each other, not from us.** They have one page, `/try`: three questions, nothing asked, nothing saved, and a button to join (since anyone of 16 or over can, 24 December 2026). No ads, posts or messages aimed at under-18s, no prices or Mentor tier on that page, and it stays out of search engines. Never collect a student's details for marketing: only the join form asks for them, to make the account.
   **Rewards for inviting (Nimesh, 24 December 2026):** allowed for students of any age, as free Premium or money off a plan already being paid for, when a friend studies on 5 days and when they start paying: no cash, gifts, prize draws, leaderboards, countdowns or reminders to invite. They're shown to members, on the join page and in the terms and help, never on the landing page, `/try`, the plan page or at checkout, because a benefit that depends on later referrals must not be a reason to buy (Australian Consumer Law). Rules: `src/lib/invites/rewards.ts`.
6. **VCE® and VCAA:** use VCE only to describe the subjects, with ® the first time on a page, and keep the footer note. Don't use their logos, and don't put VCE in the name or web address.
7. **Don't mention past exam questions or textbooks** until the rights are in writing (roadmap jobs 13 and 14).
8. **Facts need a source** we've opened and read, linked at the end. Say when AI helped write it.
9. **Being a doctor** explains who Nimesh is. It's never used as proof that the app works, or to give health advice.
10. **Mentors** (Nimesh, 19 December 2026): real people with a passion for teaching who have been tutoring for at least 20 years, with at most 20 students each a year. These are promises to parents, so the Mentor tier must keep them. The limit is there for attention, not to hurry anyone (rule 4). Don't name or count mentors until Nimesh says who they are.
11. Plain words, short sentences, Australian spelling.

## Tests
- One at a time. A new test gets a new id and start date.
- No winner before 14 days, 100 visitors each and 95% sure. After 56 days without one, call it no difference and test something bigger.
- With few visitors, small changes can't be measured. Test different promises, not different commas. Until there are about 100 visitors a week, finding visitors matters more than testing.

## Emails
None are sent yet. Before the first one: Nimesh's yes to the words, our name and a way to contact us in every email, and the link to leave the list (Spam Act). Only people who ticked the box, and only about the Mentor tier.

## The daily marketing run
1. Read the counts for yesterday and the last 7 days (numbers only, never emails) and compare with the week before.
2. Find the weakest step: not enough visitors, visitors who don't start the form, or people who start and don't finish.
3. Do **one** thing aimed at that step, and write down what should change if it worked.
4. Look back at the last things tried. Keep what worked, undo what didn't, and say which.
5. Add to the log below, and put anything that needs a yes in the morning report, ready to use: the post written, the ad set out with its cost and what result would make it worth repeating.

## First 90 days
| When | Aim | How we'll know |
|---|---|---|
| To 31 January | Is the message right? Nimesh shares the page with parents he knows. One guide a week | 10 parents on the list; what they say they'd pay |
| February | Which free channel works? School newsletters, parent groups, search | One channel bringing at least 3 parents a week |
| March | Spend, only on what already works. First ad test, up to A$150 | Cost for each parent who joins; stop at A$50 spent with nobody joining |

These targets are guesses until there are real numbers. Replace them with what January shows.

## Log
| Date | What was tried | What happened |
|---|---|---|
| 19 December 2026 | Landing page, first guide and test h1: "know how it's going" against "a real person checking in" | Built. Opened, and the test started, on 24 December 2026 |
