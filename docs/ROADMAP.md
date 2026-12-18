# Roadmap: the one to-do list

Work from the top. Each job is one branch and one pull request, and is finished only when its "Done when" line is true.
Who can approve what: CLAUDE.md section 7, "Who decides what". What was built before 18 December 2026 is in CLAUDE.md sections 9 and 10.

**Goal for 1 January 2027:** five VCE subjects ready, students have reasons to come back, and parents can see how it's going.
**Goal for 2027:** fix what real use shows, then make the app fit for paying families.

## Last night (night of 18 to 19 December 2026)

**Built**
- #79: after a quiz, a wrong multiple choice answer shows *why* the right option is right. The explanations were already saved but only the daily review showed them. Merged 19 December.
- 157 new questions, as drafts in files, so that every topic has at least 16 quiz questions (job 3): 138 General Maths, 8 Methods, 10 Psychology, 1 Biology. Two files are attached to the nightly build chat of 18 December: `study-club-drafts-2026-12-18.html` to read and `.json` to load. Nothing is in the database.

**Checked**
- The last 198 original Chemistry multiple choice and 6 Psychology number questions were answered without looking at the saved answer: all match. Every original multiple choice and number question in Chemistry, Biology and Psychology has now been worked twice.
- All 661 original written answers in those subjects were read through (346 Chemistry, 165 Biology, 150 Psychology) and the equations and calculations worked again: no errors found. The saved answers were on screen for these, so it is a weaker check than the one above.
- The 157 drafts: the General Maths and Methods number answers are worked out by code, and a second Claude worked all 157 without seeing the answers. It found no wrong answers; six questions were reworded. Every number answer was also run through the app's own marking.
- The code merged on 18 December (quiz, flags, feedback, shared dashboard) was read through. No faults found. Reading is not the same as using it.

**Not tested:** #79 in a real quiz while signed in; anything on a real iPhone or iPad; the drafts in the app; the pages from #70 to #78 while signed in.

**Merged:** only these notes.

**Choices Nimesh might have made differently**
- #79 wasn't on the roadmap. It was found while checking answers and is a few lines long.
- The new questions are mostly number answers (87) and multiple choice (62), with 8 written, so marking them costs almost nothing.
- Graphs and networks are described in words, so no figures are needed.

**Stuck:** nothing. Skipped because they need the Mac, a device or Nimesh: jobs 5 to 7 and 9.

**Money:** the app's AI has cost 32 US cents so far in December.

**To know:** 1 new note is waiting on the feedback board. There are no open question flags or safety flags.

**Waiting for Nimesh's yes**
1. Load the 157 draft questions (read them in the .html file first; each has a number, so single ones can be left out). *Nimesh said yes on 19 December. Not loaded yet: the .json file is only in the nightly build chat of 18 December, so it has to be attached to another chat or loaded from that one.*

**Answered by Nimesh on 19 December**
- #79 merged; the live deployment succeeded. Still to be seen in a real quiz.
- Putting Test Student's topics back after the Feynman test: left for now, so don't list it as waiting for approval until he brings it up. Nothing was changed: Chemistry T01 and Psychology T04 (with 31 unused cards) still show Explained. Test data only.

**Merged on 18 December, still to be seen working by a person**
- The home page with one card per subject, the quiz one question at a time, help with typing equations, the Feedback button and board, the shared dashboard for parents and mentors, and flags on questions (#70 to #78).
- The daily review changes topic with each new card, and `19/20` is marked right for 0.95 (live site).
- The next review question shows from its first line, and the app opens from a home screen icon without browser bars (real iPhone).
- The parent page shows Test Student's week, with no answers or failed tries (as Test Parent).

## Before 1 January 2027

1. ☑ **General Maths: topics loaded** (18 December 2026, 20 approved).
2. ☑ **General Maths: tried as a student** (18 December 2026): quiz passed, review opens.
3. ☐ **More questions for thin topics,** so a second try can be all new. *157 drafted and checked on 18 December 2026; approved by Nimesh on 19 December, not loaded yet. Once loaded, every topic in the five subjects has at least 16.*
   Done when: every topic has at least 16 quiz questions.
4. ☑ **Re-check the original questions' answers** in Chemistry, Biology and Psychology (18 December 2026): one fault found and fixed. The written answers were checked with the saved answer in view. The list for a teacher to sample is `docs/TEACHER-CHECK.md`; *finding a teacher needs Nimesh.*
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
