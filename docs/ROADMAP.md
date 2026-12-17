# Roadmap: the one to-do list

Work from the top. Each job is one branch and one pull request, and is finished only when its "Done when" line is true.
Who can approve what: CLAUDE.md section 7, "Who decides what". What was built before 18 December 2026 is in CLAUDE.md sections 9 and 10.

**Goal for 1 January 2027:** five VCE subjects ready, students have reasons to come back, and parents can see how it's going.
**Goal for 2027:** fix what real use shows, then make the app fit for paying families.

## Waiting for review

| Job | Where | Done when |
|---|---|---|
| Daily review changes topic with every new card | #57 | Test Student sees the topic change between new cards on the live site |
| Number answers: fractions, and minus signs on iPhones | #58 | `19/20` is marked right for 0.95 on the live site |
| Phone review: start at the top, zoom figures | #59 | The next question shows from its first line on a real phone |
| Student home: study days and next quiz | #60 | Both show the right days and topics for Test Student on the live site |
| Parent page: week summary and where to help | #61 (after #60) | Test Parent sees Test Student's week, with no answers or failed tries |
| Add to home screen | #62 | It opens from an icon on a real iPhone, without browser bars |
| Quiz answers survive a page reload | #63 | Reloading halfway through a quiz on the live site keeps the answers |
| Faster student home page | #66 | Test Student's ratings are unchanged, and the page opens in under 2 seconds on a phone connection |
| Standing rules and this list | #65 | Merged |
| General Maths: the subject itself | #64 (database change first) | `GENM34` shows on the mentor Topics page |

## Before 1 January 2027

1. ☐ **General Maths: load the topics.** 20 drafts are ready on the Mac in `Claude outputs/general maths/drafts/`. *Needs Nimesh: approve the topics, after #64.*
   Done when: `GENM34` has 20 approved topics, and Test Student can open one.
2. ☐ **General Maths: load the checked questions.** 142 original drafts are in the same folder. *Needs Nimesh: someone checks a sample first.*
   Done when: every topic has at least 5 quiz questions approved, and Test Student has passed one quiz.
3. ☐ **Methods: load 38 more questions for thin topics** (T02, T04, T06, T08, T11, T16). Drafts are in `Claude outputs/methods/drafts/`. *Needs Nimesh: someone checks a sample first.*
   Done when: every one of those topics has at least 16 quiz questions, so a second try can be all new.
4. ☐ **Re-check the original questions' answers** in Chemistry, Biology and Psychology (1,327), without looking at the saved answer first. Make a list for a teacher to sample. *Started 18 December 2026: all 100 original Chemistry number questions were worked again, and all 100 match.*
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
9. ☐ **General Maths past exam questions** from the papers on the Mac (2023 to 2026 and NHT).
    Done when: every usable question is drafted with the official answer, and questions that need a diagram are flagged.
10. ☐ **Feynman step, part 1:** the student explains a topic by typing, or with the device's own dictation, and the AI checks it against the key points. Design: `docs/FEYNMAN.md`. *Needs Nimesh: the design, the database change and the safety prompt.*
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
