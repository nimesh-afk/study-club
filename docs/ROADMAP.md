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

**Approved and done later that night (Nimesh: "approve all"):** #67 merged and its database change applied; the 40 questions from 2025 Exam 1 loaded with their figures; Chemistry question 2031 fixed; Test Student enrolled in General Maths.

**Feynman, tested live as Test Student:** a weak explanation (both planted mistakes found, not passed), a strong one (5 of 5, Explained), a good Psychology answer about stress (passed, no flag), and one with a student's own distress inside it (help shown, flag raised, not passed). About 1.0 to 1.4 US cents a try. Reading access was checked for each role.
**General Maths, tested live:** Test Student passed the T19 quiz 8 out of 8 at phone width, with exam figures and labels showing, and its questions went into the daily review.

**Merged later that day (Nimesh's yes):** #70, the student home page with one card per subject, and study days per subject on the parent page; and #71, app feedback, with its database change applied and the privacy page updated. Not tried signed in yet. Also #72 (a symbol and tint for each subject) and #73 (quiz one question at a time, help with typing equations). And #76, feedback pins and a board, with its database change applied and the privacy page updated. Not tried signed in yet. And #77, one dashboard for parents and mentors (also not tried signed in yet).

**Waiting for Nimesh's yes**
1. Put Test Student's topics back after the test: Chemistry T01 to Practising, and remove the Psychology T04 progress row and its review cards. Test data only. The database tool asks for a confirmation, and nobody was there to give it.
2. Flags on questions (branch `feat/question-flags`): the database change `20261218160000_question_flags`, the privacy page wording, and merging.

**To know:** the mentor page shows one "Please check in" flag from this test (Test Student, 18 December, source `explain`). It isn't a real student.

Merged on 18 December, still to be seen working by a person:
- The daily review changes topic with each new card, and `19/20` is marked right for 0.95 (live site).
- The next review question shows from its first line, and the app opens from a home screen icon without browser bars (real iPhone).
- The parent page shows Test Student's week, with no answers or failed tries (as Test Parent).

## Before 1 January 2027

1. ☑ **General Maths: topics loaded** (18 December 2026, 20 approved).
2. ☑ **General Maths: tried as a student** (18 December 2026): quiz passed, review opens.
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
10. ☑ **Feynman step, part 1** (18 December 2026, live). Design: `docs/FEYNMAN.md`. Next: see whether students use it before starting part 2.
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

- **Google sign-in: parked by Nimesh, 18 December 2026.** Built in #74; don't merge it, and don't list it as waiting for approval until he brings it up. Still to do: finish the setup in Google Cloud, switch Google on in Supabase (the steps are in #74), then his yes to the log-in and privacy page changes.
- Reminders (needs a choice about how, and new privacy wording).
- Tune the review timing from real results.
- More subjects; English 3&4 needs its own design first.
- Year 8 Maths: left out (Nimesh, 18 December 2026).
