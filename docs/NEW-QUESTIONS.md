# New questions we can sell

**Done on 19 December 2026.** 1,266 new questions are live in all five subjects, and every topic meets the targets below. The counts under "How many" are from before that. Use this page as the rules for writing any more. Still to do: the key points in our own words, a teacher's sample, and a try in a real quiz.

**Goal (Nimesh, 19 December 2026):** write new questions for every subject, so the app can be sold without anyone else's permission. **The VCAA questions all stay in the database** and Nimesh will switch them on later: never retire or delete them.
Read this with CLAUDE.md sections 5, 6 and 9 (the subject writing rules are in section 9).

## Where a new question may come from
The permission problem only goes away if a question isn't based on one particular VCAA or Edrolo question. A reworded or "same skill, new numbers" version of theirs still carries the problem. This is a cautious working rule, not legal advice.

| Use | Don't use |
|---|---|
| The course content: what the topic's key points say students must know. Facts and skills are free to test | VCAA exam questions, stems, diagrams, data, options or marking guides as a starting point |
| General subject knowledge | Edrolo questions, worked answers, scenarios or chapter order |
| The weak spots listed in CLAUDE.md section 9, as skills to test | Our questions with `Edrolo` in `source_ref`, or any `VCAA …` question. Don't open them while writing |
| Ordinary exam words such as "explain", "compare" and "calculate" | Wording copied from the study design. Say it in our own words |

So: choose a key point and a skill, invent a scenario and numbers, write the question, then work out the answer.

## How many
Counted on 19 December 2026: approved questions from neither VCAA nor Edrolo. Target for each topic: **16 for quizzes** (multiple choice, number, short answer), so a second try is all new, and **3 extended** in the sciences for the daily review. Quiz kinds: about half multiple choice, the rest number or short answer. Cover every key point at least once and spread the difficulty.

| Subject | Quiz questions to write | Extended to write | Have now, for quizzes |
|---|---|---|---|
| CHEM34 | 260 | 60 | T02 4, T04 3, T07 1, T08 3, T09 12, T14 7, T15 1, T16 7, T17 7, T19 5, T20 10, others 0 |
| BIOL34 | 288 | 55 | 0 to 3 in every topic |
| PSYC34 | 278 | 55 | T11 9, T18 5, T20 9, others 0 to 3 |
| METH34 | 226 | – | T02 5, T04 6, T06 5, T08 8, T11 6, T14 4, T16 8, others 0 to 2 |
| GENM34 | 40 | – | 11 to 16: every topic can already fill a quiz |

Order: Chemistry, Biology, Psychology, Methods, then the General Maths top-up. One topic at a time, one subject per batch.

## Writing each batch
1. Read the topic's title, statement and key points from the database (`objectives`, read only).
2. Write the questions in the database's format (CLAUDE.md section 4, `questions`). Describe graphs and tables in words, so no figures are needed.
3. `source_ref`: `Original T05, from the course 1`, then 2, 3 and so on. It must start `Original ` and must never contain `Edrolo` or `VCAA`: that's how the app tells which questions can be sold.
4. `status` is `draft` and `answer.ai_suggested` is `true`. Number answers are worked out by code, with a sensible tolerance.
5. Give each subject its own unused range of `source_seq`.

## Checking each batch
- A second Claude, which hasn't seen the answers, works every question. Any mismatch is fixed or dropped.
- Number answers go through the app's own marking (`src/lib/checkpoint/rules.ts`).
- Only after writing is finished, compare each question with the VCAA and Edrolo-modelled ones in the database. Same scenario, same data or close wording: drop it and write another.
- Check against the subject's rules in CLAUDE.md section 9. For Psychology, also the content safety rules.
- Then Nimesh reviews. A teacher sampling some is still worth having: no person has checked any original yet (`docs/TEACHER-CHECK.md`).

**Never put questions or answers in this repo:** it's public, so anyone could copy what we sell. Send the drafts as a file in the chat. Load them only after Nimesh's yes.

## Key points
Students see each topic's `key_points`, which are copied from VCAA's study designs. Rewrite them in our own words, same meaning, same order and the same number of points in each topic, because the AI checks explanations against them and saved results are kept point by point. Needs Nimesh's yes before loading. General Maths and Methods were drafted on 21 December 2026 and sent in the chat (not in this repo, since the side-by-side has VCAA's text); Chemistry, Biology and Psychology are still to do.

## The old questions
**VCAA's (1,189): keep every one, approved as they are.** They're kept away from an account by its setting in #90 (`profiles.exam_questions`), not by retiring them. Nimesh turns that on when he's ready. #90 was merged on 19 December.

**Edrolo-modelled (1,194): the 510 too close to the book are retired; the other 684 stay live** (Nimesh, 19 December 2026). By the working rule at the top of this page, those 684 still carry the permission problem, so keep them away from paying families until there is written advice or permission (roadmap job 14). Every topic has at least 16 quiz questions without them, so they can be retired at any time, with his yes. Deleting retired ones for good is a separate yes: they still show in students' old quiz results.

#90 doesn't hide the Edrolo-modelled questions, so before anyone pays they need retiring, permission, or a setting of their own.
