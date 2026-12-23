# English 3/4: design for review

**Status (24 December 2026):** roadmap job C, approved by Nimesh on 23 December 2026. The first slice is built **switched off** (`ENGLISH_OPEN = false` in `src/lib/english/rules.ts`) in a pull request for his review. Nothing is loaded into the database and no student can see it.

Study Club covers VCE Units 3/4 only. English starts with **argument analysis** (the exam's Section C), then creating texts, then set-text essays later.

## The rule on material
Study Club writes **all** its own persuasive texts: invented writers, places and publications, on calm everyday issues (a car park, library hours). Visuals are described in words, so no images are needed. No set texts, VCAA exam material, past persuasive pieces or study guides, and no real people. The criteria we give feedback against are our own wording of what an analysis is judged on, not VCAA's text.

Topics for scenarios stay calm and respectful, as for psychology (CLAUDE.md section 9): no self-harm, suicide, abuse or eating disorders, and nothing that asks students about their own lives.

## Why argument analysis fits the app
The app is built on topics with key points, questions and spaced review. English is skills, not facts (CLAUDE.md section 9 said it needs its own design). Argument analysis splits well into skills that short questions can practise, plus one longer piece of writing that needs a reader:

| Part | Free | Premium |
|---|---|---|
| Skills practice: short questions on our own persuasive pieces (what's the contention, who is the audience, what effect does this phrase aim for, which quote best supports a point) | Yes: quizzes and daily review, like any subject | Yes |
| Write a whole analysis and get feedback from the AI against the criteria | No | Yes |

### Skills practice (Free)
A new subject, `ENG34`, with six draft topics for argument analysis (key points in our own words, in `docs/drafts/english-argument-analysis.json`):
1. Contention, arguments and point of view
2. Audience, purpose and context
3. Tone and how it shifts
4. Persuasive language and its intended effects
5. Visuals working with words
6. Writing the analysis: structure, quotation and vocabulary

Questions use the existing question bank: multiple choice is marked by the app, short answers by the cheap AI model against a model answer (as in every subject), and longer ones go to the daily review with self-rating. Each question carries the part of the persuasive piece it is about in its `context`, so it stands alone. `source_ref` starts `Original ` (our own) and never names VCAA or a study guide. **48 questions are drafted for review, 8 in every topic** (30 multiple choice, 18 short answer), on three pieces: two opinion pieces on the same issue, one with a photograph and a graph described in words, and a speech. A separate check answered the 30 multiple-choice questions without the key and matched every one; four contexts it found too thin were fixed. A quiz needs at least 5 per topic, so a first quiz works in every topic; about 16 a topic (as in the other subjects) would let a second try be all new.

### Writing feedback (Premium)
`/student/english` (switched off): the student reads a piece with its background box, writes 250 to 1,200 words, and asks for feedback.
- One AI call (the main model), through `src/lib/ai/client.ts`: the safety prompt, the monthly budget, each student's limit, and a row in `ai_usage` (`purpose` = `argument_feedback`) with its cost.
- The AI comments on each of four criteria: one thing that works and one next step, pointing to a spot in the student's writing, then one exercise to try next.
- **It never writes the essay**: no rewritten paragraphs, model paragraphs or sentences to copy; each comment is capped at about 45 words by the prompt and 320 characters by the code.
- **It never predicts a mark**: the prompt forbids it, the answer has no place for one, and the code drops any comment that looks like a mark, grade or score.
- At most 3 pieces a day for each student.
- The distress rule applies as everywhere else: writing about the issue in the piece is not a concern; a student's own distress is, and if unsure the AI flags. The flag (`safety_flags` source `writing`) has no text to read, because nothing is saved.

**Cost:** about 3,000 tokens in and 600 out per piece with the main model, so roughly 2 US cents by today's prices. The job's estimate of 10 to 15 US cents per essay leaves a wide margin; measure it on a test account before students use it.

## Privacy
Nothing the student writes is saved: it stays in their browser tab, goes to the AI when they ask, and is forgotten (like "Check with AI" in the daily review). **Saving drafts needs Nimesh's yes on new privacy wording**, so it isn't built. The privacy page already says written answers checked by the AI are sent to it and not kept; if this goes ahead, add English writing to that sentence (his yes).

## Before students use it
1. Nimesh's yes to this design, the two pieces and the draft topics and questions.
2. **An English teacher checks 20 sample pieces of feedback** (made from sample analyses of different quality), and the prompt is changed until they're happy.
3. Write more questions (towards 16 a topic) and more pieces (a letter, an editorial with a cartoon described in words).
4. His yes to the database change (`20261224120000_writing_flags`), loading `ENG34`, and switching `ENGLISH_OPEN` on.
5. If drafts are to be saved: new privacy wording first.

## Later
- **Creating texts** (Section B): the same pattern, with its own criteria.
- **Set-text essays** (Section A): needs a choice of texts and care with copyright; we would not reproduce set texts.
