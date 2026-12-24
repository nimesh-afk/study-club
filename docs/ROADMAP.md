# Roadmap: the one to-do list

Work from the top. Each job is one branch and one pull request, and is finished only when its "Done when" line is true.
Who can approve what: CLAUDE.md section 7, "Who decides what". What was built before 18 December 2026 is in CLAUDE.md sections 9 and 10.

**Goal for 1 January 2027:** five VCE subjects ready, students have reasons to come back, and parents can see how it's going.
**Goal for 2027:** fix what real use shows, then turn the app into a business that can grow, in three tiers (Nimesh, 19 December 2026). The longer vision, from a large free audience to selling Study Club to tutors, is in "The vision" below (23 December 2026).

**First in 2027 (Nimesh, 19 December 2026): the student audience.** Aim for 20 students who practise on 3 or more days a week by the end of Term 1. They arrive through friends' invite links. Parents and the mentor waitlist come second; tutors bringing their own students, third.

## The vision (Nimesh, 23 December 2026)

Study Club is a business that earns an income, in four steps:
1. **Capture the largest audience** by giving most of the content away free.
2. **Charge a premium for AI**: the AI checks and explains a student's work (the Premium tier).
3. **Charge an ultra premium for a human tutor**: a real person connected to the student (the Mentor tier).
4. **Sell Study Club to other tutors**, to run with their own students.

What this changes (Claude's reading, each change waiting for Nimesh's yes; jobs 22 to 24 below):
- Free should hold most of the content, not one subject as now.
- A large audience needs public sign-up, not only invite links. Under 16, a parent still agrees first.
- Selling to tutors needs tutor accounts: their own students, dashboard and billing. Today every account is separate and there are no groups.
- Free content is still distributed content: jobs 13 and 14 (VCAA and Edrolo rights, key points in our own words) apply before a large free audience, not only before anyone pays. So does job 17 (who answers safety flags), because the audience is children. The outside privacy and safety review (job 15) comes later: see "Professional advice" below.
- Paid tiers are sold to parents and to students of any age (Nimesh, 24 December 2026: "anyone can pay"). Students still see no adverts for other tiers.
- Suggested order: a free audience while the rights are sorted, then Premium for parents, then the Mentor tier, then tutors once real use shows students keep coming back.

### For Claude Duet
Duet helps Nimesh with the business side (inbox, calendar, marketing drafts, getting his decisions ready). The nightly Claude Code build looks after the app, the database and the tests; Duet changes none of them. Duet drafts and Nimesh sends: no messages to students or parents, no spending and no signing without his yes for that one thing. Marketing claims follow `docs/MARKETING.md`. Where Duet can help most: the "Commercial from 1 January" table below, the rights for jobs 13 and 14, and the costs and steps for jobs 22 to 24.

## Approved by Nimesh, 23 December 2026: jobs A, B and C

His decisions:
- **Premium is A$20 a month per student, for all subjects** (not for each subject). *CLAUDE.md section 9 reworded to match (Nimesh's yes, 24 December).*
- **Study Club covers VCE Units 3/4 only** (no Units 1/2).
- **Payments (#91) are no longer parked:** finish them in Stripe **test mode only**.
- **The tutor section is built now, switched off,** and no tutors are invited until there are 100+ free or 10+ Premium students.

All three are group 2 work: pull requests for his review, never merged by Claude, nothing switched on for real users, no live database changes.

A. ☐ **Premium payments with Stripe** (builds on #91). Test mode until Nimesh says yes to live. One price: Premium, A$20 a month per student, AUD, its price id in an environment setting. A linked parent or the student can pay (Nimesh, 24 December 2026; it was 16 and over); students see no adverts for paid tiers. Stripe Checkout (subscription) to subscribe and Stripe's customer portal to change card or cancel; no card details reach our servers. Webhooks (subscription created, updated, deleted; invoice paid; invoice payment failed; charge refunded) with signature checks, each handled once, setting the student's tier. Cancel: Premium to the end of the paid month, then Free. Failed payment: a short grace, then Free. A tier change never deletes progress. Refunds follow a rule Nimesh hasn't chosen yet. **Paying accounts see only Study Club's own questions:** fix `mayShow` so the 684 Edrolo-modelled questions (refs starting `Original `) never reach a paying account. Screen wording (terms, privacy, plan page) needs his yes; the plan page names exactly which Units 3/4 subjects Premium covers. Deleting an account cancels its subscription. The admin can still set tiers; family club members stay Premium without paying. Tested with his test accounts, never named in the repo or reports.
   *Built in #108; merged 24 December with Nimesh's yes, database change in. Test mode only. **Tried with Stripe's sandbox on 24 December:** paying, a second payer refunded, cancelling and undoing it, a refund, a failed card, and the end of a plan with progress kept. Not tried: a real monthly renewal, the 7 days' grace running out, a dispute, the plan page on a phone.*
   Done when (test mode): a test parent subscribes and the test student shows Premium; cancelling returns to Free at the month's end with progress kept; Stripe's failed-payment card is handled; a refund is handled.
B. ☐ **Study Club for tutors** (job 24 below). A tutor role set up by the admin. A tutor sees only students linked to them, never another tutor's, including in mentor rankings. Consent as today (a parent first under 16, 16+ for themselves). A tutor dashboard for each student like the parent one (days studied, quizzes tried and passed, daily review, stuck topics; no answers). Tutors' students see only Study Club's own questions unless the admin switches others on. Safety flags as for any student. A monthly count of each tutor's active students. Everything behind an admin switch, **off**.
   *Built in #109; merged 24 December with Nimesh's yes, database change in. Still switched off.*
   Done when: two test tutors each see only their own students, an under-16 test student can't start until a parent agrees, and the monthly count matches test data.
C. ☐ **English 3/4, starting with argument analysis** (exam Section C). Study Club writes all its own persuasive texts: no set texts, VCAA exam material or study guides. Free: skills practice in quizzes and daily review. Premium: a student writes a piece and the AI gives feedback against the marking criteria; it never writes the essay and never predicts a mark. About 10 to 15 US cents of AI per essay, logged in `ai_usage`. Then creating texts; set-text essays later. **Before students use it:** an English teacher checks 20 sample pieces of feedback, and saving students' drafts needs Nimesh's yes on new privacy wording.
   *Design and first build, switched off, in #110 (24 December): three pieces, draft topics and 48 questions (8 a topic), Premium feedback. Merged 24 December with Nimesh's yes, database change in, still switched off. Waiting for an English teacher.*
   Done when: argument analysis practice works for a test student on Free, and essay feedback for a test student on Premium, with the teacher's check and the privacy wording still listed as waiting.

## Asked for by Nimesh, 24 December 2026: job D, the parts map (heat map)

His words: break the whole syllabus into finer parts, make sure there are questions for each part, and give students a heat map of how they're doing on each part from the questions they answer. Parents see it too. Chemistry first, other subjects later; the number of parts is Claude's to decide.

D. ☐ **Chemistry parts map.**
   1. ☑ 114 parts, in our own words: `docs/drafts/chem34-parts.json`.
   2. ☑ Every approved CHEM34 question (1,051) tagged with its main part and at most one more: `docs/drafts/chem34-question-parts.json`. 27 fitted a part in another topic better and are tagged with that part.
   3. ☑ **Our own questions for the thin parts.** Before this, counting every question, 101 of the 114 parts have 6 or more. Counting only our own (what new and paying accounts see), 87 parts have fewer than 6, and two have none. About 240 new original questions would give every part 6 of our own. Write them as drafts in a file, following `docs/NEW-QUESTIONS.md` and the chemistry rules in CLAUDE.md section 9, each tagged with its part, `source_ref` starting `Original `; then his yes to load and approve them. Gap list: run the coverage count in the pull request again. **Drafted 24 December:** 244 questions (110 multiple choice, 40 number, 91 short, 3 extended) fill all 87 thin parts to 6, sent to Nimesh as a file in the project thread and kept out of this public repo. **Loaded and approved 24 December with his yes** (`source_seq` 45101 to 47030, one part tag each). Every loaded question was compared with the file, and every part now has at least 6 of our own, counting a question's main part and its second part. Counting main parts only, 48 parts still have 3 to 5.
   4. ☑ The map, for students and parents, with "practise this part": #118, merged 24 December with his yes.
   5. ☑ Loaded 24 December with his yes: database change `20261224130000_topic_parts` applied and recorded, 114 parts and 1,238 tags (all 1,051 questions; every part has at least one). Test Student's answers so far give 1 green, 2 amber and 9 "not enough answers yet". ☐ Still to see it signed in as Test Student and Test Parent (the workspace can't log in).
   Done when: Test Student sees the Chemistry map, practises a red part and sees it change, Test Parent sees the same map without answers, and every part has at least 6 of our own questions.

## Asked for by Nimesh, 24 December 2026: job E, phones first

E. ☐ **The whole app made for phones**, because that's what students will use. Bottom tab bar, main buttons under the thumb, the question near the top of the screen, nothing covering the answers, and bigger things to tap, for students, parents, mentors and the admin. Built and tried in a phone-sized browser on the real app with made-up accounts.
   Done when: Nimesh has said yes to the pull request, and a quiz, a daily review session and the parent page have been used on a real iPhone.

D2. ☐ **Biology parts map** (Nimesh, 24 December: "also work on biology, ensure biology 3/4 has enough questions"). Done the same way as Chemistry, and loaded on 24 December.
   1. ☑ 124 parts, in our own words: `docs/drafts/biol34-parts.json`.
   2. ☑ Every approved BIOL34 question (864) tagged with its main part and at most one more: `docs/drafts/biol34-question-parts.json`. The keys are `source_seq`, not question ids.
   3. ☑ 268 new questions drafted (142 multiple choice, 22 number, 104 short), `source_seq` 55119 to 57044. Every topic already had enough for a quiz. Counting only questions based on neither VCAA nor Edrolo, 111 of the 124 parts had fewer than 6; with these, every part has at least 6, counting main and second parts (62 have fewer than 6 as a main part). A second Claude worked them all without the answers and every multiple-choice and number answer matched; 24 that were too close to VCAA or Edrolo-modelled ones were replaced. No teacher has checked them. The file is in the project's files, not in this public repo.
   4. ☑ Loaded and approved 24 December with his yes: 124 parts, 1,090 tags on the 864 earlier questions, and the 268 questions with one tag each. Every row was compared with the file. ☐ Still to see it signed in as Test Student and Test Parent (the workspace can't log in).
   Done when: Test Student sees the Biology map and practises a part, and every part has at least 6 of our own questions.

D3. ☐ **Psychology parts map** (Nimesh, 24 December: "lets do psychology heat map"). Done the same way as Biology, and loaded on 24 December.
   1. ☑ 134 parts, in our own words: `docs/drafts/psyc34-parts.json`. T20 (research methods) has 14, because it covers so much.
   2. ☑ Every approved PSYC34 question (742) tagged with its main part and at most one more: `docs/drafts/psyc34-question-parts.json`. The keys are `source_seq`, not question ids.
   3. ☑ 313 new questions drafted (188 multiple choice, 3 number, 122 short), `source_seq` 65118 to 67061. Counting only questions based on neither VCAA nor Edrolo, 121 of the 134 parts had fewer than 6, and one had none (T20.11); with these, every part has at least 6, counting main and second parts (71 have fewer than 6 as a main part). A second Claude worked them all without the answers and every multiple-choice and number answer matched; 31 that were too close to VCAA or Edrolo-modelled ones were replaced. No teacher has checked them. The file is in the project's files, not in this public repo.
   4. ☑ Loaded and approved 24 December with his yes: 134 parts, 976 tags on the 742 earlier questions, and the 313 questions with one tag each. Every row was compared with the files. Before approving, 10 explanations that named an answer by its position ("the second option") were reworded, because the order had been shuffled since they were written. ☐ Still to see it signed in as Test Student and Test Parent (the workspace can't log in).
   Done when: Test Student sees the Psychology map and practises a part, and every part has at least 6 of our own questions.

D4. ☐ **Methods parts map** (Nimesh, 24 December: "Yes build out the subjects"). Done the same way as Psychology, and loaded on 25 December.
   1. ☑ 97 parts, in our own words: `docs/drafts/meth34-parts.json`.
   2. ☑ Every approved METH34 question (592) tagged with its main part and at most one more: `docs/drafts/meth34-question-parts.json`. The keys are `source_ref`, because `source_seq` isn't unique among the Methods questions.
   3. ☑ 272 new questions drafted (110 multiple choice, 91 number, 71 short), `source_seq` 72117 to 73740. Counting only our own questions, 89 of the 97 parts had fewer than 6; with these, every part has at least 6, counting main and second parts (28 have fewer than 6 as a main part). A second Claude worked them all without the answers. Every multiple-choice and number answer matched except in a question it found a fault in; the 6 it raised were fixed afterwards (a second right option, a rule that jumped, and wording). They were compared with the VCAA questions in the app and with the text of past papers, and none is a copy; a few pairs are the same standard skill with different numbers. No teacher has checked them. The file is in the project's files, not in this public repo. The 2024 papers and the 2025 NHT paper are scans, so for those only the questions already in the app were compared.
   4. ☑ Loaded and approved 25 December with his yes: 97 parts, 710 tags on the 592 earlier questions, and the 272 questions with one tag each. Every row was compared with the files. ☐ Still to see it signed in as Test Student and Test Parent (the workspace can't log in).
   Done when: Test Student sees the Methods map and practises a part, and every part has at least 6 of our own questions.

D5. ☐ **General Maths parts map** (Nimesh, 24 December: "Yes build out the subjects"). Done the same way as Psychology, and loaded on 25 December.
   1. ☑ 103 parts, in our own words: `docs/drafts/genm34-parts.json`.
   2. ☑ Every approved GENM34 question (360) tagged with its main part and at most one more: `docs/drafts/genm34-question-parts.json`. The keys are `source_ref`, the same as Methods.
   3. ☑ 273 new questions drafted (97 multiple choice, 115 number, 61 short), `source_seq` 83106 to 85024. Counting only our own questions, 96 of the 103 parts had fewer than 6; with these, every part has at least 6, counting main and second parts (23 have fewer than 6 as a main part). A second Claude worked them all without the answers. Every multiple-choice and number answer matched; 3 it found unclear or too close to call were reworded afterwards. They were compared with the VCAA questions in the app and with the text of past papers, and none is a copy; a few pairs are the same standard skill with different numbers. No teacher has checked them. The file is in the project's files, not in this public repo. The 2024 papers and the 2025 NHT papers are scans, and only VCAA 2025 Exam 1 is in the app for this subject, so the new questions weren't compared with those four papers.
   4. ☑ Loaded and approved 25 December with his yes: 103 parts, 397 tags on the 360 earlier questions, and the 273 questions with one tag each. Every row was compared with the files. ☐ Still to see it signed in as Test Student and Test Parent (the workspace can't log in).
   Done when: Test Student sees the General Maths map and practises a part, and every part has at least 6 of our own questions.

D6. ☐ **Specialist Maths Units 3/4, a new subject** (Nimesh, 24 December: "Yes build out the subjects"). Loaded and approved on 25 December with his yes.
   1. ☑ 19 topics and 94 parts, in our own words, key points included: `docs/drafts/spec34-topics.json` and `docs/drafts/spec34-parts.json`.
   2. ☑ 541 original questions drafted (212 multiple choice, 147 number, 182 short), `source_seq` 110101 to 111929. Every topic has at least 22 quiz questions and every part at least 6, counting main and second parts. The file is in the project's files, not in this public repo.
   3. ☑ In the app's code: the subject (`SPEC34`, migration `20261225090000_add_specialist34_and_physics34`, applied), its symbol, and symbol keys for typing maths.
   4. ☑ Loaded and approved 25 December with his yes: every topic, part, question and part tag was compared with the files first. Two explanations that named an answer by its position were reworded. ☐ Still to do: see it signed in.
   5. ☑ Offered to new students from 25 December (Nimesh: "Add them"): the join form, the public pages, the three questions on `/try` and the plan page.
   Done when: Test Student does a Specialist quiz and sees its map.

D7. ☐ **Physics Units 3/4, a new subject** (same request). Loaded and approved on 25 December with his yes.
   1. ☑ 20 topics and 103 parts, in our own words: `docs/drafts/phys34-topics.json` and `docs/drafts/phys34-parts.json`.
   2. ☑ 581 original questions drafted (212 multiple choice, 178 number, 131 short, 60 extended), `source_seq` 100101 to 102033. Every topic has at least 20 quiz questions and 3 extended, and every part at least 6, counting main and second parts.
   3. ☑ In the app's code: as for Specialist (`PHYS34`, the same migration).
   4. ☑ Loaded and approved as for Specialist. ☐ Still to do: see it signed in.
   5. ☑ Offered to new students, as for Specialist.
   Done when: Test Student does a Physics quiz and sees its map.

   **Checks on both:** a second Claude worked every question without the answers, and all 750 multiple-choice and number answers matched, using the app's own marking. It raised 7 unclear questions, which were reworded and worked again. The questions were compared by computer with the text of the past VCAA papers (Physics from 2002, Specialist from 2006; scans were read by computer too), and the closest pairs were read: 4 Physics questions were too close and were changed. Many others are the same standard skill with different numbers. For Specialist, symbols don't copy well from the papers, so short calculations could only be compared roughly. No teacher has checked them.
   **Choices Nimesh might have made differently:** the topics and parts were compared with VCAA's official study designs, and every key knowledge point is covered by a topic. Sorting fields into static and changing has no question of its own yet. Refraction and polarisation are left out of Physics, because they aren't in Units 3 and 4 now. The Specialist part on lines and circles in the complex plane is assumed knowledge that exams use. No question needs a diagram, so reading graphs, circuits and field drawings is thin.

## Asked for by Nimesh, 24 December 2026: job H, customer support

His words: help in the app and by email, all managed by Claude, so he doesn't touch it. How it runs: `docs/SUPPORT.md`.

H. ☐ **Customer support.**
   1. ☑ Help centre at `/help` and the new privacy wording: #125, merged 24 December with his yes.
   2. ☑ Mailbox `support@thestudyclub.au` (A$11.80 a month), connected to Claude beside his own Gmail on 24 December.
   3. ☑ Scheduled task "Study Club support", 7:40 am and 4:40 pm from 24 December, replying without checking with Nimesh first (his yes). Tested with a one-off run: it read, answered and labelled a made-up safety email, and the alert reached his phone. ☐ A second task from another chat, "Study Club support inbox", does the same job from 1 January 2027: one must be switched off before then, or people get two replies.
   4. ☐ Check that replies reach mail outside his Google account (a parent's Gmail or Outlook) and don't land in spam.
   5. ☑ How the privacy page describes the AI for support emails: they're read in Nimesh's own Claude account, not through the commercial API that the paragraph above it describes. Merged 24 December with his yes (#128).
   Done when: a test email from Test Parent's address gets a correct reply from the Study Club address with nobody touching it, and a made-up safety email reaches Nimesh's phone.

## Asked for by Nimesh, 24 December 2026: job R, rewards for inviting friends

His words: "this is going to be the biggest driver", with both people rewarded. His final rules (that evening): the friend gets 30 days, then Free; the inviter gets 7 days when the friend studies on 5 days, and 30 more (or A$20 off a bill) when the friend's Premium is paid for; at most 20 a year.

R. ☐ **Rewards for inviting friends.** Built, and switched on at Nimesh's request, 24 December (`INVITE_REWARDS` in `src/lib/invites/rewards.ts`). Rules: CLAUDE.md section 9.
   The code and database change went in first, switched off (#136).
   The reward for paying can't be earned until Premium is on sale (job A).
   Later, at 100 paying students: a lawyer's look at the reward terms (referral selling) and an accountant's at GST on the A$5 and A$20 credits. The monthly AI limit needs another look as numbers grow.
   Next: a link for parents (needs job 23, part 2). Friends of 16 or over no longer wait for a yes (job 23, part 1).
   Done when: a made-up friend joins from Test Student's link on the live site, gets 30 days, studies on 5 of them, and Test Student gets 7 days.

## The three tiers (Nimesh, 19 December 2026)

| Tier | What they get | Rough cost per student each month |
|---|---|---|
| **Free** | One subject, quizzes, daily review, progress, parent view | A few cents of AI |
| **Premium** | Every subject. AI checks every written answer and explains it. "Teach this topic" | About A$8 of AI for a heavy user |
| **Mentor** (waitlist) | Premium, plus a weekly check-in with a real person who has seen their progress | About A$110 of a person's time |

- Nimesh asked for three tiers, with AI checking in Premium and a weekly person in the waitlist tier. What goes in Free, and the rest of each list, is Claude's suggestion until he changes it.
- Costs are estimates. Premium: 20 checks a day for 22 days at about 1.2 US cents each. Mentor: 30 minutes a week at A$50 an hour. No prices have been chosen.
- Safety help and safety flags are the same in every tier, never a paid extra.
- Tiers are in the app from job 20a, set by the admin. Everyone in the club is on Premium, and nothing can be bought until jobs 13, 14 and 16 to 19 are done.
- Order: AI checking (job 8a) in January; jobs 16 and 17 in February and March; then a small paid trial (job 20) with the Mentor waitlist open (job 21).

## Commercial from 1 January 2027 (Nimesh's aim, 19 December 2026)

In this order. A parent can pay only when every line is done; until then, the waitlist is open and the club carries on.

| What | Who | Job |
|---|---|---|
| Written permission for VCAA questions, and for selling the Edrolo-modelled ones | Nimesh | 13, 14 |
| Vercel Pro and Supabase Pro (over A$60 a month together, so check the A$100 limit) | Nimesh | 7, 18 |
| Who answers safety alerts, and how fast | Nimesh | 17 |
| ABN and GST: done. Refund rule: on `/refunds` (his yes, 24 December). Terms: on `/terms`, Claude's draft, his yes on 24 December; a lawyer reads them later, see "Professional advice" (seller: Geval Pty Ltd, trading as Study Club; Premium A$20 a month per student, all subjects: Nimesh, 23 December) | Nimesh | 19 |
| Parents download and ask to delete (#89) | Claude: done | 19b |
| A version without VCAA questions (#90): new accounts don't see them unless the admin switches them on | Claude: done | 13 |
| Key points in our own words: they're VCAA's text now. All five subjects drafted (General Maths and Methods 21 December; Chemistry, Biology and Psychology 22 December), waiting for Nimesh's yes to load them | Claude: drafted | 13 |
| New questions from neither VCAA nor Edrolo (1,266 live, 19 December). **Keep every VCAA question: Nimesh will switch them on later.** Rules: `docs/NEW-QUESTIONS.md` | Claude: done | 13, 14 |
| The 684 Edrolo-modelled questions still live (510 too-close ones are retired): retire them, get permission, or hide them from paying accounts. Nimesh chose to keep them live for the club | Nimesh | 14 |
| Parent sign-up and consent, terms page | Claude | 19 |
| Payments: **no longer parked (Nimesh, 23 December).** Built and tried in test mode (job A; #91 closed). Going live needs: Nimesh's Stripe account approved, a live key, price and webhook in Vercel's Production settings, `REAL_PAYMENTS` on, and every line above | Nimesh, then Claude | 19, A |

Checked on 19 December: VCAA needs a permission form for commercial use, may charge a fee, and gives no time limit, so it may not arrive by 1 January. Without VCAA or Edrolo-modelled questions, every topic in all five subjects has at least 16 quiz questions. In Victoria, tutoring children needs a Working with Children Check. The Children's Online Privacy Code starts in December 2027. Not legal advice.

## Last night (night of 24 December 2026)

**Built**
- Jobs A, B and C added to this roadmap with Nimesh's decisions of 23 December (#107).
- **Job A, Premium payments with Stripe, test mode** (#108, replaces #91): one price, A$20 a month per student for every Units 3/4 subject; a linked parent or a student of 16+ who agreed for themself can pay, and a student under 16 never reaches checkout; Stripe Checkout and the customer portal; webhooks for the six events, each handled once; cancel keeps Premium to the end of the paid month; 7 days' grace after a failed payment; refunds recorded for the admin (rule not chosen); paying accounts see only our own questions (the 684 Edrolo-modelled ones and VCAA's are left out); deleting an account cancels its subscription.
- **Job B, Study Club for tutors, switched off** (#109, stacked on #108): tutor role and link, a tutor dashboard like the parent one plus quizzes tried and passed, tutors' students on our own questions unless the admin switches others on, and an admin page with each tutor's active students this month and last.
- **Job C, English 3/4 argument analysis, switched off** (#110): the design (`docs/ENGLISH.md`), two persuasive pieces we wrote, draft `ENG34` topics and 12 skills questions in a file (not loaded), and Premium writing feedback against our own criteria that never writes the essay or gives a mark, and saves nothing.
- Preview links (Vercel log-in needed): `study-club-git-feat-premium-payments-mithuru.vercel.app`, `study-club-git-feat-tutors-mithuru.vercel.app`, `study-club-git-feat-english-argument-mithuru.vercel.app`.
- These notes (#111).
- **Extra run (Nimesh asked, just after midnight):** jobs A to C were already built and nobody had commented on them, so it added to job C (#110): a third piece, a reply to the car park piece with a photograph and a graph described in words, and 36 more draft questions, so every topic has 8 (48 in all). These notes again (#112).

**Checked**
- Lint, tests and the production build pass on every pull request (148 tests on #108, 153 on #109, 134 on #110); all three preview deployments built.
- Each migration ran on a throwaway Postgres with every migration before it, with access checks for each role: on #108 the student, linked parent and admin read a subscription and nobody else does, and only server code writes; on #109 two tutors each read only their own student, never quiz attempts or safety flags, and an under-16 student without a parent's agreement is refused; on #110 only the new `writing` flag source is added.
- Screens at 375 px with made-up data: the plan page in seven states (#108) and the English reading and writing page with all three pieces, including the described visuals (#110). Nothing too wide.
- English questions: a separate check answered the 30 multiple-choice questions without the answer key and matched all 30. It found four contexts too thin to answer from alone; they were filled out. Every quotation in a question was checked against the pieces word for word.
- #107's production deployment is READY.

**Not tested:** anything with Stripe itself (no test keys here), the real AI's English feedback and its cost, signed-in screens (tutor pages, plan pages with real accounts), a real iPhone or iPad. No migration was applied to the live database.

**Merged:** #107 (roadmap only) and these notes (#111, #112).

**Choices Nimesh might have made differently**
- *Payments (#108):* 7 days' grace after a failed payment. A paying account never sees VCAA questions, even if the admin's setting is on, because VCAA's permission is for paid use. The payer chooses which of the five subjects the student studies, at no extra cost. A refund changes no tier until he picks the rule. A student of 16+ reaches their plan page only through a plain "Your plan" link in the footer, shown only to them; other students see nothing about paid tiers. The admin can still change a paying student's tier, which lasts until Stripe next reports a change.
- *Tutors (#109):* tutors see quiz tries that weren't passed (parents see only passes), as numbers; tutors don't see safety flags; "active" means a daily review answer or a quiz try that month.
- *English (#110):* feedback is Premium and Mentor only, at most 3 pieces a day, the main AI model, and nothing is saved.
- #91 is left open for Nimesh to close, since #108 replaces it.

**Stuck:** nothing. Skipped because they need the Mac, a device, money or Nimesh: jobs 5 to 7, 9, 11 and 12.

**Money:** the app's AI has cost 33 US cents so far in December (no calls in the last day; none made tonight). Well under the limits.

**To know:** 1 new note is waiting on the feedback board (the same one, from 18 December). There are no open question flags and no unreviewed safety flags. No student activity in the last day.

**Merged on 24 December with Nimesh's yes ("merge all", in the chat after the morning report):** #108, #109 and #110, each after lint, tests and the production build passed again, with its database change in first. `20261224100000_subscriptions` was already in the live database and recorded (matching the final version, empty), although these notes said it wasn't; `20261224110000_tutors` and `20261224120000_writing_flags` were applied and recorded that morning. Payments, tutors and English all stay switched off. CLAUDE.md's Premium price line reworded (his yes).

**Waiting for Nimesh's yes**
1. **Payments:** tried in test mode, refund rule (#122) and terms (#123) live, #91 closed. Left for him: finish Stripe's activation form (support email `support@thestudyclub.au`, links to `/terms`, `/privacy` and `/refunds`); ask Curve whether "Study Club" is registered as a business name; delete the Vercel bypass secret when Stripe testing is over.
2. **Tutors (#109):** stays switched off until there are 100+ free or 10+ Premium students. Before switching on: privacy page wording saying tutors see progress, and tutor billing.
3. **English (#110):** before students use it, an English teacher checks 20 sample pieces of feedback and the 48 answers; more questions (towards 16 a topic); the draft topics and questions are still in a file, not loaded; saving drafts would need new privacy wording (not built).
4. **Key points in our own words, all five subjects:** General Maths and Methods (sent in the chat on 21 December) and Chemistry, Biology and Psychology (sent on 22 December), each with an update script. His yes is needed to load them into the live database; nothing has been changed there. **The files are only in those two nightly build chats** (looked for on 24 December: not in the repo, on the Mac or in email), so the quickest way is his yes in each of those chats, which still have the files. Save the current wording first. After loading: try "Teach this topic" once as Test Student in a few subjects to see that the AI still marks fairly. Premium's plan page lists these five subjects, and their key points are still VCAA's words until then.
5. **Landing page (job 21a): opened on 24 December 2026** at Nimesh's request ("open them now", a week before his planned 1 January), with the Vercel team already on Pro. Done: the database change `20261219120000_marketing` rehearsed on the live database with a rollback (server writes and counts; only the admin reads; students, parents, mentors and logged-out visitors get nothing), then applied and recorded; `PUBLIC_PAGES_OPEN` set to `true`, the privacy page dated 24 December, and the headline test started that day. Nimesh's rule: it can open as soon as he has seen exactly what goes live, not wait for 1 January. Still to do, details in `docs/LANDING-LAUNCH.md`:
    1. ☑ His yes to the privacy, terms and refunds pages as they were live on 24 December, with the three fixes. This is his own review. A lawyer and a privacy reviewer look later: see "Professional advice".
    2. The nightly marketing run: prompt ready in `docs/MARKETING-RUN.md`, not set up. Needs his yes for that scheduled task.
    3. ☑ `thestudyclub.au` points at the site (24 December), and logging in there works.
    4. A person checks the 15 answers on the students' page `/try`. Claude worked them again on 24 December and found none wrong.
6. **Parts map, Chemistry (job D):** merged (#118) and loaded on 24 December. The 244 new questions for thin parts were loaded and approved the same day. Nothing is waiting here.
7. **Parts maps, Methods and General Maths (jobs D4 and D5):** 200 parts, the tags and 545 new questions were loaded and approved on 25 December with his yes. Nothing is waiting here.
- Already on the landing page at his request (19 December): he has mentored Year 12 kids for 20 years; mentors are real people with a passion for teaching, at least 20 years of tutoring and at most 20 students each a year. Still open: will he be one of the mentors himself?

**Answered by Nimesh on 19 December**
- 1,266 new questions are loaded and approved, and 510 Edrolo-modelled ones too close to the book are retired; the other 684 stay. To test: a quiz and a daily review in each subject as Test Student.
- The 157 new questions are loaded and approved. Not seen in the app by a person yet.
- #79 merged; the live deployment succeeded. Still to be seen in a real quiz.
- Putting Test Student's topics back after the Feynman test: left for now, so don't list it as waiting for approval until he brings it up. Nothing was changed: Chemistry T01 and Psychology T04 (with 31 unused cards) still show Explained. Test data only.

**Merged on 19 December, still to be seen working by a person**
- Students of 16 or over agree for themselves (#98, Nimesh's yes; database change applied). To test: an admin adds a made-up student of Year 12 who agrees for themself, logs in, sees the welcome page and nothing else, agrees, and gets in.
- The students' page `/try` (#97). Open since 24 December with the parents' page. A person should still check its 15 answers (`src/lib/marketing/try-questions.ts`).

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

## Professional advice: at 100 paying students

Nimesh, 24 December 2026: he engages a lawyer, an accountant and a privacy reviewer only then, so none of them holds up payments. Until then nobody qualified has checked these, and no page may say otherwise. VCAA and Edrolo permission (jobs 13 and 14) is separate and still comes first.

- **Lawyer:** the terms and refunds pages, students under 18 paying for themselves, and the invite reward terms.
- **Accountant:** GST on Premium and on the A$5 and A$20 credits.
- **Privacy and child safety (job 15):** the privacy page, how families agree, and whether the Children's Online Privacy Code applies.

Two dates don't wait for that: new subscription rules on 1 July 2027 and the Children's Online Privacy Code on 10 December 2027. Claude checks our pages against both beforehand.

## Before anyone pays

Nothing here is legal advice. None of it can be skipped, except job 15, which Nimesh has moved to later: each one could stop the app or break a promise to a family. *All need Nimesh.*

13. ☐ **Exam questions** (Nimesh is sorting the publishing rights, 19 December 2026; nothing in writing yet)**:** ask VCAA for permission for paid use, or build a version with original questions only.
    Done when: there is written permission, or no VCAA question can reach a paying family.
14. ☐ **Textbook-modelled questions** (Nimesh is sorting this too)**:** the Edrolo permission is for the club. Check that the originals can be sold.
    Done when: there is written advice or permission, and any question in doubt is kept out of the paid version.
15. ☐ **Privacy and safety review** by someone qualified, including the Children's Online Privacy Code. *Moved by Nimesh, 24 December 2026: at 100 paying students, not before anyone pays.*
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
20. ☐ **A small paid trial.** *The trial needs jobs 13, 14 and 16 to 19 first, and Nimesh's prices.*
    Done when: a test family on each tier sees only what that tier includes, and safety help works the same in all of them.
21a. ☐ **Landing page and marketing results** (Nimesh, 19 December 2026). Built and merged (#87), **open since 24 December 2026** (#114): landing page, waitlist, guides, headline test and results page. Plan and rules: `docs/MARKETING.md`. The steps to open it are at the top of this file.
    Done when: the page is live, a test sign-up shows on `/mentor/marketing` and can leave the list, and the daily marketing run has reported once.
21. ☐ **Mentor tier waitlist.** *The form is built with job 21a.* A parent (not the student) can ask to join. Before any mentor starts: at least 20 years of tutoring and at most 20 students each a year (both promised on the landing page), a Working with Children Check, contact rules, and notes a parent can read. *New data and new privacy wording: needs Nimesh.*
    Done when: a parent can join and leave the list, and Nimesh can see how many are waiting.

## The vision: growth (Nimesh, 23 December 2026)

Each of these waits for Nimesh's yes before it is built, and none comes before the "Before anyone pays" jobs it depends on.

22. ☐ **Free holds most of the content:** every subject's quizzes, daily review and progress free; AI checking and "Teach this topic" stay in Premium. *Changes a product rule (`src/lib/tiers.ts`): needs Nimesh's yes. Depends on jobs 13 and 14.*
    Done when: Test Student on Free can study every subject, and sees no AI checking or adverts.
23. ☐ **Public sign-up** for students of 16 or over and for parents, with a parent agreeing first under 16. *Log-ins, accounts and consent: group 3, needs Nimesh's yes for each part. Depends on jobs 17 and 19.*
    1. Students of 16 or over join by themselves: built 24 December at Nimesh's request ("anyone can join automatically"), #140, before jobs 17 and 19 are done.
    2. ☐ Parents join by themselves and add a child under 16. Not built: it needs a decision on how we know the person agreeing really is a parent. Until then they email us.
    Done when: a test family can join without an invite link, and a student under 16 can't start until a parent agrees.
24. ☐ **Study Club for tutors:** a tutor runs the app with their own students, sees their dashboard and pays for each student. *Nimesh, 23 December: build it now, switched off, as job B above; no tutors invited until 100+ free or 10+ Premium students.*
    Done when: two test tutors each see only their own students, and neither can see the other's.
25. ☐ **Cheaper AI with open models** (Nimesh, 24 December 2026). *Built, switched off: every use stays on Claude.* What it would save, the hosts, the comparison (ready, not run) and the steps: `docs/OPEN-MODELS.md`. No hurry: it only saves on written feedback, and AI costs cents a month now.
    Done when: Nimesh has seen the comparison and chosen a model for each use. Before any student's work goes to one, the privacy wording is live and families have been told.

## Later

- **Google sign-in: parked by Nimesh, 18 December 2026.** Built in #74; don't merge it, and don't list it as waiting for approval until he brings it up. Still to do: finish the setup in Google Cloud, switch Google on in Supabase (the steps are in #74), then his yes to the log-in and privacy page changes.
- Reminders (needs a choice about how, and new privacy wording).
- Tune the review timing from real results.
- More subjects. English 3&4: job C above (argument analysis first). VCE Units 3/4 only, no Units 1/2 (Nimesh, 23 December).
- Year 8 Maths: left out (Nimesh, 18 December 2026).
