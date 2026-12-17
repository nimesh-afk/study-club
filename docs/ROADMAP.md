# Roadmap: the one to-do list

Work from the top. Each job is one branch and one pull request, and is finished only when its "Done when" line is true.
Who can approve what: CLAUDE.md section 7, "Who decides what". What was built before 18 December 2026 is in CLAUDE.md sections 9 and 10.

**Goal for 1 January 2027:** five VCE subjects ready, students have reasons to come back, and parents can see how it's going.
**Goal for 2027:** fix what real use shows, then make the app fit for paying families.

## Last night (18 December 2026)

**Merged:** #57 to #66 (Nimesh's yes). **Loaded, with his yes:** General Maths, its 20 topics and 142 questions; 38 more Methods questions. Every row was compared with its file and matched.
**Built:** #67, the Feynman step in writing. Drafts of all 40 questions from the VCAA 2025 General Maths Exam 1 (on the Mac, `Claude outputs/general maths/drafts/past exams/`).
**Checked:** 306 original answers worked again without looking at the saved one: 100 Chemistry number questions, 101 Chemistry multiple choice and all 105 Psychology multiple choice. All match. One question needs a small fix (below).
**Not tested:** #67's database change and its AI prompt; anything on a real iPhone or iPad; the parent and mentor pages signed in.
**Fixed:** General Maths draft 1207 had $935 as its answer. It was loaded with the right one, $936.

**Waiting for Nimesh's yes**
1. #67: the database change, the AI prompt and the privacy page wording.
2. Load the 40 exam questions from 2025 Exam 1 (10 of them need their figure, which is cut out and ready).
3. Chemistry question 2031 (T01, "Which list puts the nutrients in order from most to least energy per gram?"): option D, "Fat, carbohydrate, water", is also in order. Change its last item so that only B is right.
4. Enrol Test Student in General Maths, so a quiz and a review can be tried on the live site (job 2).

## Waiting for review

| Job | Where | Done when |
|---|---|---|
| Feynman step, part 1 | #67 (database change first) | See job 10 |

Merged on 18 December, still to be seen working by a person:
- The daily review changes topic with each new card, and `19/20` is marked right for 0.95 (live site).
- The next review question shows from its first line, and the app opens from a home screen icon without browser bars (real iPhone).
- The parent page shows Test Student's week, with no answers or failed tries (as Test Parent).

## Before 1 January 2027

1. ☑ **General Maths: topics loaded** (18 December 2026, 20 approved).
2. ☐ **General Maths: try it as a student.** 142 questions are approved, 7 or 8 for each topic. *Needs Nimesh: enrol Test Student in General Maths on the People page, or say yes to Claude doing it.*
   Done when: Test Student has passed one General Maths quiz.
3. ☐ **More questions for thin topics,** so a second try can be all new. Under 16 quiz questions: every General Maths topic (the past exams in job 9 will help); Methods T01, T07, T14, T17; Psychology T08, T11, T18; Biology T01.
   Done when: every topic has at least 16 quiz questions.
4. ☐ **Re-check the original questions' answers** in Chemistry, Biology and Psychology (1,327), without looking at the saved answer first. Make a list for a teacher to sample. *Done so far, all matching: Chemistry number questions (100) and multiple choice up to `source_seq` 5014 (101); all Psychology multiple choice (105); Biology multiple choice and number questions (17 December). Left: Chemistry multiple choice after 5014 (198), Psychology number questions (6), and the written answers in all three.*
   Done when: every original has been worked twice, and each mismatch is fixed or listed for Nimesh.
5. ☐ **Three-account test on real devices** (student, parent, mentor; phone, iPad, laptop). *Needs Nimesh for the devices.*
   Done when: each account has been used on each device, and every fault has a pull request.
6. ☐ **Confirm people and subjects** on the People page. *Needs Nimesh.*
   Done when: every student has the right subjects and at least one linked mentor.
7. ☐ **Supabase Pro** (no pausing, daily backups). *Needs Nimesh: it costs money.*
   Done when: the project is on Pro and a backup from the last day is listed.

## January to March 2027: fix what real use shows

8. ☐ **Weekly look at real use:** days studied, quizzes tried, where students stop, faults in the logs. Counts only, no names in the report.
   Done when: the first four weekly summaries are in the daily report, each with the top three fixes.
9. ☐ **General Maths past exam questions** from the papers on the Mac (2023 to 2026 and NHT). *2025 Exam 1 is drafted. The nightly run can't reach the Mac, so this needs a session with the Mac on. 2024 Exams 1 and 2 and both 2025 NHT papers are scans.*
    Done when: every usable question is drafted with the official answer, and questions that need a diagram are flagged.
10. ☐ **Feynman step, part 1:** the student explains a topic by typing, or with the device's own dictation, and the AI checks it against the key points. Design: `docs/FEYNMAN.md` (approved). Built in #67. *Needs Nimesh: the database change, the AI prompt and the privacy wording.*
    Done when: Test Student can reach "Explained" on one topic, a distress message raises a flag, and the cost per try is known.
11. ☐ **A separate test database,** so previews and tests never touch real students. *Needs Nimesh: it may cost money.*
    Done when: preview links use made-up data only, and the live database is used only by the live site.
12. ☐ **Feynman step, part 2:** recorded voice. Only if part 1 is used. *Needs Nimesh: a new service and new privacy wording.*
    Done when: a student can speak for two minutes, see the text, fix it and have it checked, and no audio is kept.

## Before anyone pays

Nothing here is legal advice. None of it can be skipped: each one could stop the app or break a promise to a family. *All need Nimesh.*

13. ☐ **Exam questions:** ask VCAA for permission for paid use, or build a version with original questions only.
    Done when: there is written permission, or no VCAA question can reach a paying family.
14. ☐ **Textbook-modelled questions:** the Edrolo permission is for the club. Check that the originals can be sold.
    Done when: there is written advice or permission, and any question in doubt is kept out of the paid version.
15. ☐ **Privacy and safety review** by someone qualified, including the Children's Online Privacy Code.
    Done when: the advice is in writing and each point is done or has a job here.
16. ☐ **Separate clubs:** one family's or group's people, progress and flags can't be seen by another's.
    Done when: access tests with two clubs show no shared rows for any role.
17. ☐ **Someone responsible for safety flags** in every club, and what happens if nobody looks.
    Done when: a flag in a test club is seen by the right adult within the agreed time.
18. ☐ **Paid hosting and a private code repository** (the current hosting plan is for non-commercial use).
    Done when: hosting is on a commercial plan, and the total is still under the monthly limit.
19. ☐ **Sign-up, consent, terms, refunds and payments.**
    Done when: a test family can join, pay in test mode, leave, and have its data deleted.

## Later

- Reminders (needs a choice about how, and new privacy wording).
- Tune the review timing from real results.
- More subjects; English 3&4 needs its own design first.
- Year 8 Maths: left out (Nimesh, 18 December 2026).
