# Roadmap: the one to-do list

Work from the top. Each job is one branch and one pull request, and is finished only when its "Done when" line is true.
Who can approve what: CLAUDE.md section 7, "Who decides what". What was built before 18 December 2026 is in CLAUDE.md sections 9 and 10.

**Goal for 1 January 2027:** five VCE subjects ready, students have reasons to come back, and parents can see how it's going.
**Goal for 2027:** fix what real use shows, then turn the app into a business that can grow, in three tiers (Nimesh, 19 December 2026).

**First in 2027 (Nimesh, 19 December 2026): the student audience.** Aim for 20 students who practise on 3 or more days a week by the end of Term 1. They arrive through friends' invite links. Parents and the mentor waitlist come second; tutors bringing their own students, third.

## The three tiers (Nimesh, 19 December 2026)

| Tier | What they get | Rough cost per student each month |
|---|---|---|
| **Free** | One subject, quizzes, daily review, progress, parent view | A few cents of AI |
| **Premium** | Every subject. AI checks every written answer and explains it. "Teach this topic" | About A$8 of AI for a heavy user |
| **Mentor** (waitlist) | Premium, plus a weekly check-in with a real person who has seen their progress | About A$110 of a person's time |

- Nimesh asked for three tiers, with AI checking in Premium and a weekly person in the waitlist tier. What goes in Free, and the rest of each list, is Claude's suggestion until he changes it.
- Costs are estimates. Premium: 20 checks a day for 22 days at about 1.2 US cents each. Mentor: 30 minutes a week at A$50 an hour. No prices have been chosen.
- Safety help and safety flags are the same in every tier, never a paid extra.
- Tiers are in the app from job 20a, set by the admin. Everyone in the club is on Premium, and nothing can be bought until jobs 13 to 19 are done.
- Order: AI checking (job 8a) in January; jobs 15 to 17 in February and March; then a small paid trial (job 20) with the Mentor waitlist open (job 21).

## Commercial from 1 January 2027 (Nimesh's aim, 19 December 2026)

In this order. A parent can pay only when every line is done; until then, the waitlist is open and the club carries on.

| What | Who | Job |
|---|---|---|
| Written permission for VCAA questions, and for selling the Edrolo-modelled ones | Nimesh | 13, 14 |
| Vercel Pro and Supabase Pro (over A$60 a month together, so check the A$100 limit) | Nimesh | 7, 18 |
| Privacy and child safety review by someone qualified | Nimesh | 15 |
| Who answers safety alerts, and how fast | Nimesh | 17 |
| ABN, GST or not, and refund rule for the terms (seller: Geval Pty Ltd, trading as Study Club; A$20 a month for each subject) | Nimesh | 19 |
| Parents download and ask to delete (#89) | Claude: done | 19b |
| A version without VCAA questions (#90): new accounts don't see them unless the admin switches them on | Claude: done | 13 |
| Key points in our own words: they're VCAA's text now. All five subjects drafted (General Maths and Methods 21 December; Chemistry, Biology and Psychology 22 December), waiting for Nimesh's yes to load them | Claude: drafted | 13 |
| New questions from neither VCAA nor Edrolo (1,266 live, 19 December). **Keep every VCAA question: Nimesh will switch them on later.** Rules: `docs/NEW-QUESTIONS.md` | Claude: done | 13, 14 |
| The 684 Edrolo-modelled questions still live (510 too-close ones are retired): retire them, get permission, or hide them from paying accounts. Nimesh chose to keep them live for the club | Nimesh | 14 |
| Parent sign-up and consent, terms page | Claude | 19 |
| Payments: **parked by Nimesh, 19 December** (#91, test mode). Don't merge it or list it as waiting until he brings it up | Later | 19 |

Checked on 19 December: VCAA needs a permission form for commercial use, may charge a fee, and gives no time limit, so it may not arrive by 1 January. Without VCAA or Edrolo-modelled questions, every topic in all five subjects has at least 16 quiz questions. In Victoria, tutoring children needs a Working with Children Check. The Children's Online Privacy Code starts in December 2027. Not legal advice.

## Last night (night of 22 to 23 December 2026)

**Built**
- Chemistry, Biology and Psychology key points in our own words (Commercial table, job 13), as drafts sent in the chat, not in the repo (they sit beside VCAA's wording): 72 Chemistry, 56 Biology and 45 Psychology points, with an update script for each subject. Same order and the same number of points in every topic, so saved "Teach this topic" and notes results still line up. With last night's General Maths and Methods drafts, all five subjects are now drafted.
- These notes (#103).

**Checked**
- Each update script was run on a throwaway local database with made-up rows: it changed all 20 topics in its own subject, skipped a topic whose number of key points had changed, and left other subjects and retired topics alone.
- Each new point was compared with VCAA's by the longest run of identical words. The longest runs left are lists of names (compound classes, immune cells, sleep disorders, the Galapagos finches and Howea palms examples) and the study design's own terms for Aboriginal and Torres Strait Islander topics, kept on purpose (section 9: use the study design's terms).
- Lint, tests and the production build pass on this pull request (docs only).

**Not tested:** the new wording with the AI that checks "Teach this topic"; the new wording on a student's topic page; anything signed in; anything on a real iPhone or iPad.

**Merged:** only these notes.

**Choices Nimesh might have made differently**
- The "Teach this topic" check compares an explanation with these points, so a few points now say things a little more plainly than VCAA does (for example Chemistry T06 "the way particles are lined up when they collide" for "orientation"). The scientific term is kept beside the plain words wherever a student would be marked on it.
- Terms for Aboriginal and Torres Strait Islander topics (Country, Country and Place, songlines, social and emotional wellbeing, cultural continuity and self-determination, "a multimodal system of knowledge patterned on Country") were kept as the study design has them rather than reworded, to avoid getting them wrong. That leaves a few short VCAA phrases.
- Not done: parent sign-up and the terms page (log-ins and accounts, and the refund rule is still Nimesh's to choose), and the weekly look at real use (job 8), which waits for real students from 1 January.

**Stuck:** nothing. Skipped because they need the Mac, a device, money or Nimesh: jobs 5 to 7, 9, 11 and 12.

**Money:** the app's AI has cost 33 US cents so far in December (1 call in the last day). Well under the limits.

**To know:** 1 new note is waiting on the feedback board (the same one as the last two reports). There are no open question flags and no unreviewed safety flags.

**Waiting for Nimesh's yes**
1. **Key points in our own words, all five subjects:** General Maths and Methods (sent in the chat on 21 December) and Chemistry, Biology and Psychology (sent on 22 December), each with an update script. His yes is needed to load them into the live database; nothing has been changed there. After loading: try "Teach this topic" once as Test Student in a few subjects to see that the AI still marks fairly.
2. **Opening the landing page (job 21a): on 1 January 2027, not before.** #87 was merged on 19 December at his request with the public pages **switched off** (`PUBLIC_PAGES_OPEN` in `src/lib/marketing/config.ts`), because Vercel's free plan doesn't allow commercial use. Don't list it as waiting for him until 1 January, and don't switch it on alone. In this order:
    1. Nimesh moves Vercel to Pro.
    2. His yes to the database change, to opening the pages and the new privacy wording, and to the nightly marketing run.
    3. Rehearse the database change `20261219120000_marketing` with a rollback and a check for each role, then apply and record it. **It's in the repo but has NOT been applied.**
    4. Set `PUBLIC_PAGES_OPEN` to `true` and the privacy page's "Last updated" date; set the headline test's start date to that day. Merge, then join with a test address and leave again.
    5. Set up the nightly marketing run (a scheduled task following `docs/MARKETING.md`), and add its results to the morning report.
    6. He chooses a web address. Free on 19 December: `studyclubvic.com`, `thestudyclub.app`.
- Already on the landing page at his request (19 December): he has mentored Year 12 kids for 20 years; mentors are real people with a passion for teaching, at least 20 years of tutoring and at most 20 students each a year. Still open: will he be one of the mentors himself?

**Answered by Nimesh on 19 December**
- 1,266 new questions are loaded and approved, and 510 Edrolo-modelled ones too close to the book are retired; the other 684 stay. To test: a quiz and a daily review in each subject as Test Student.
- The 157 new questions are loaded and approved. Not seen in the app by a person yet.
- #79 merged; the live deployment succeeded. Still to be seen in a real quiz.
- Putting Test Student's topics back after the Feynman test: left for now, so don't list it as waiting for approval until he brings it up. Nothing was changed: Chemistry T01 and Psychology T04 (with 31 unused cards) still show Explained. Test data only.

**Merged on 19 December, still to be seen working by a person**
- Students of 16 or over agree for themselves (#98, Nimesh's yes; database change applied). To test: an admin adds a made-up student of Year 12 who agrees for themself, logs in, sees the welcome page and nothing else, agrees, and gets in.
- The students' page `/try` (#97). It opens with the parents' page on 1 January, behind the same switch. A person should check its 15 answers first (`src/lib/marketing/try-questions.ts`).

**Merged on 18 December, still to be seen working by a person**
- The home page with one card per subject, the quiz one question at a time, help with typing equations, the Feedback button and board, the shared dashboard for parents and mentors, and flags on questions (#70 to #78).
- The daily review changes topic with each new card, and `19/20` is marked right for 0.95 (live site).
- The next review question shows from its first line, and the app opens from a home screen icon without browser bars (real iPhone).
- The parent page shows Test Student's week, with no answers or failed tries (as Test Parent).

## Before 1 January 2027

1. ☑ **General Maths: topics loaded** (18 December 2026, 20 approved).
2. ☑ **General Maths: tried as a student** (18 December 2026): quiz passed, review opens.
3. ☑ **More questions for thin topics,** so a second try can be all new (19 December 2026, 157 loaded).
   Done when: every topic has at least 16 quiz questions.
4. ☑ **Re-check the original questions' answers** in Chemistry, Biology and Psychology (18 December 2026): one fault found and fixed. The written answers were checked with the saved answer in view. The list for a teacher to sample is `docs/TEACHER-CHECK.md`; *finding a teacher needs Nimesh.*
5. ☐ **Three-account test on real devices** (student, parent, mentor; phone, iPad, laptop). *Needs Nimesh for the devices.*
   Done when: each account has been used on each device, and every fault has a pull request.
6. ☐ **Confirm people and subjects** on the People page. *Needs Nimesh.*
   Done when: every student has the right subjects and at least one linked mentor.
7. ☐ **Supabase Pro** (no pausing, daily backups). *Needs Nimesh: it costs money.*
   Done when: the project is on Pro and a backup from the last day is listed.

## January to March 2027: fix what real use shows

8a. ☐ **AI checks written answers in the daily review** (Premium, part 1). *Merged 19 December 2026 (#84, Nimesh's yes), with its privacy page wording. The real AI's replies haven't been checked yet: try a good, a weak and a wrong answer as Test Student.*
    Done when: a student can have a written answer checked and explained, still rates it themselves, and a worrying answer shows help and raises a flag.

8. ☐ **Weekly look at real use:** days studied, quizzes tried, where students stop, faults in the logs. Counts only, no names in the report.
   *The queries and the summary template are ready in `docs/WEEKLY-LOOK.md` (23 December 2026); the first summary is due on the Monday night after students start.*
   Done when: the first four weekly summaries are in the daily report, each with the top three fixes.
9. ☐ **General Maths past exam questions** from the papers on the Mac (2023 to 2026 and NHT). *2025 Exam 1 is drafted. The nightly run can't reach the Mac, so this needs a session with the Mac on. 2024 Exams 1 and 2 and both 2025 NHT papers are scans.*
    Done when: every usable question is drafted with the official answer, and questions that need a diagram are flagged.
10. ☑ **Feynman step, part 1** (18 December 2026, live). Design: `docs/FEYNMAN.md`. Next: see whether students use it before starting part 2.
11. ☐ **A separate test database,** so previews and tests never touch real students. *Needs Nimesh: it may cost money.*
    Done when: preview links use made-up data only, and the live database is used only by the live site.
12. ☐ **Feynman step, part 2:** recorded voice. Only if part 1 is used. *Needs Nimesh: a new service and new privacy wording.*
    Done when: a student can speak for two minutes, see the text, fix it and have it checked, and no audio is kept.

## Before anyone pays

Nothing here is legal advice. None of it can be skipped: each one could stop the app or break a promise to a family. *All need Nimesh.*

13. ☐ **Exam questions** (Nimesh is sorting the publishing rights, 19 December 2026; nothing in writing yet)**:** ask VCAA for permission for paid use, or build a version with original questions only.
    Done when: there is written permission, or no VCAA question can reach a paying family.
14. ☐ **Textbook-modelled questions** (Nimesh is sorting this too)**:** the Edrolo permission is for the club. Check that the originals can be sold.
    Done when: there is written advice or permission, and any question in doubt is kept out of the paid version.
15. ☐ **Privacy and safety review** by someone qualified, including the Children's Online Privacy Code.
    Done when: the advice is in writing and each point is done or has a job here.
16. ☑ **Separate accounts** (Nimesh, 19 December 2026: each account, not just each family; #85). *Not tried signed in yet.* Students' data was already separate; this closes the question bank and source documents to mentors, and lets the admin remove a link.
    Done when: access tests with two unrelated sets of accounts show no shared rows for any role, and it's live.
17. ☐ **Someone responsible for safety flags** in every club, and what happens if nobody looks.
    Done when: a flag in a test club is seen by the right adult within the agreed time.
18. ☐ **Paid hosting and a private code repository** (the current hosting plan is for non-commercial use). *Paid hosting is needed before the landing page goes live (job 21a).*
    Done when: hosting is on a commercial plan, and the total is still under the monthly limit.
19. ☐ **Sign-up, consent, terms, refunds and payments.**
    Done when: a test family can join, pay in test mode, leave, and have its data deleted.
19b. ☐ **Parents can download their child's information and ask for the account to be deleted.** *Merged 19 December 2026 (#89, Nimesh's yes), database change applied. Not tried signed in yet.*
    Done when: Test Parent has downloaded a file, asked and changed their mind, and a made-up account has been deleted with nothing left behind.
20a. ☐ **Tiers in the app:** each student account has a tier and its own monthly AI limit. *Merged 19 December 2026 (#86, Nimesh's yes), database change applied. Not tried signed in yet.*
    Done when: it's live, and Test Student has been seen on Free and on Premium.
20. ☐ **A small paid trial.** *The trial needs jobs 13 to 19 first, and Nimesh's prices.*
    Done when: a test family on each tier sees only what that tier includes, and safety help works the same in all of them.
21a. ☐ **Landing page and marketing results** (Nimesh, 19 December 2026). Built and merged (#87), **switched off until 1 January 2027**: landing page, waitlist, guides, headline test and results page. Plan and rules: `docs/MARKETING.md`. The steps to open it are at the top of this file.
    Done when: the page is live, a test sign-up shows on `/mentor/marketing` and can leave the list, and the daily marketing run has reported once.
21. ☐ **Mentor tier waitlist.** *The form is built with job 21a.* A parent (not the student) can ask to join. Before any mentor starts: at least 20 years of tutoring and at most 20 students each a year (both promised on the landing page), a Working with Children Check, contact rules, and notes a parent can read. *New data and new privacy wording: needs Nimesh.*
    Done when: a parent can join and leave the list, and Nimesh can see how many are waiting.

## Later

- **Google sign-in: parked by Nimesh, 18 December 2026.** Built in #74; don't merge it, and don't list it as waiting for approval until he brings it up. Still to do: finish the setup in Google Cloud, switch Google on in Supabase (the steps are in #74), then his yes to the log-in and privacy page changes.
- Reminders (needs a choice about how, and new privacy wording).
- Tune the review timing from real results.
- More subjects; English 3&4 needs its own design first.
- Year 8 Maths: left out (Nimesh, 18 December 2026).
