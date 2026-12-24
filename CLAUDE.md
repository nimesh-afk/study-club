# CLAUDE.md — Study Club

This file tells Claude Code (and humans) what this app is, how it is built, and the rules we follow.
Read it fully at the start of every session. If a decision here changes, update this file in the same PR.

Next.js-specific coding guidance (kept up to date by Next.js) is in AGENTS.md:
@AGENTS.md

---

## 1. What we are building

An adaptive learning app for a small, private family study club, covering **any Victorian high school subject** (Years 7–12).

- **Subjects:** any subject a mentor sets up from its curriculum document: Victorian Curriculum 2.0 (Years 7–10) or a VCE study design (Units 1–4). **Pilot subject: VCE Chemistry Units 3&4** (study design 2024–2027). The order of what comes next is in `docs/ROADMAP.md`.
- **Users:** students (Year 7–12, about 12–18 years old, **all under 18**), mentors (adults who teach and approve content), parents (adults who watch progress).
- **Devices:** iPad, laptop, phone. Every screen must work on a phone-width screen first.
- **Access:** students of 16 or over join by themselves at `/join`, with or without a friend's link; an admin adds everyone else. Everyone logs in by email (one-time code).

### Topics
Each subject (per year level or unit pair) is split into **10–20 topics**. The AI proposes them from the curriculum document; a mentor reviews and approves them. Each topic has:
- a short title and statement,
- a list of **key points** (the curriculum dot points it covers), used to check notes and to tag questions,
- a sort order (the study design's order). Mentors can lock topics to keep that order or leave them open. There is no prerequisite graph.

Topics are stored in the existing `objectives` table (one row per topic).

### How the learning works (the student's four steps)
1. **Notes unlock the topic.** *(Switched off since 15 Dec 2026: `NOTES_REQUIRED = false` in `src/lib/progress/stages.ts`; students go straight to step 2. See section 9.)* The student photographs their handwritten notes for a topic. The AI checks that the notes cover the topic's key points (coverage, not neatness) and says which points are missing. Accepted notes unlock step 2. A mentor can override the AI's decision. Notes are the key that opens a topic; they are not proof of learning.
2. **Checkpoint quiz: 100% to pass.** 5–8 approved questions drawn at random from the topic's question bank, a **fresh draw on every attempt** (avoiding the previous attempt's questions where the bank allows). Instant feedback. **No waiting time** between attempts. Every question the student gets wrong goes straight into their review deck. Passing adds the topic's questions to the student's review deck.
3. **Daily review (Anki style).** One review **per subject**: spaced repetition on individual questions, **mixed across the subject's topics** the student has unlocked (interleaving). Multiple-choice and numeric answers are marked by the app; for written answers the student sees the model answer and rates themselves (Again / Hard / Good / Easy). They can ask the AI to check and explain a written answer first; the rating is still theirs.
4. **Feynman: "Teach this topic".** Once a topic is Secure, the student explains it in writing (typed, or with their device's own dictation). The AI compares it with the key points. Pass = at least 80% of key points ("partly" counts half) and no mistake about one; the topic becomes Explained. Rules: `src/lib/explain/rules.ts`; design: `docs/FEYNMAN.md`. Recorded voice comes later, if this is used.

### Spaced repetition (FSRS)
- Each question a student studies is a **card** with its own schedule. We use **FSRS** (the Free Spaced Repetition Scheduler used by modern Anki) via the `ts-fsrs` package (MIT licence). A correct answer pushes the next review further out; a lapse brings it back.
- **No separate decay rule:** FSRS tracks forgetting from real answers.
- **Review comes in sessions of 10 questions** in one subject, and a student can do as many sessions as they like (no daily limit). Due reviews come first (most overdue first), then new cards. The session size lives in `src/lib/srs/config.ts`.
- What comes next is decided by plain TypeScript with unit tests. **No AI call decides what comes next.**

### Topic progress (do not change without updating this file)
Each student has one stage per topic:

| Stage | Meaning | How it's reached |
|---|---|---|
| Locked | Not started | Default |
| Notes in | Notes accepted | AI (or a mentor) accepts the notes photos |
| Checkpoint passed | Core knowledge checked | 100% on a checkpoint quiz |
| Practising | Reviewing in the daily deck | Automatic after the checkpoint |
| Secure | Remembered over weeks | At least 80% of the topic's cards are scheduled 21+ days out and no more than 14 days overdue (thresholds in `src/lib/srs/config.ts`) |
| Explained | Can teach it | Feynman step passed. It stays Explained after that |

A topic can fall from Secure back to Practising if the student starts forgetting its cards or stops reviewing them. Retired questions don't count.

---

## 2. Stack

| Layer | Choice | Notes |
|---|---|---|
| Code | GitHub, one repo | See workflow rules (section 7) |
| App | Next.js (App Router, TypeScript, Tailwind) | Server Components and Server Actions by default |
| Hosting | Vercel | Functions region **`syd1`** (set in `vercel.json`) |
| Database | Supabase Postgres, Sydney (`ap-southeast-2`) | pgvector is available but **not used in V1** (see 5.3) |
| Auth | Supabase Auth (email), via `@supabase/ssr` | Sign-ups stay switched OFF in the Supabase dashboard: only our server makes accounts (`/join`, People page) |
| Files | Supabase Storage, **private** buckets only | Signed URLs, short expiry |
| AI | Claude API (Anthropic), server-side only | All calls go through `src/lib/ai/` |

Model names live in **one** place: `src/lib/ai/models.ts`. Default: a Sonnet-class model for tutoring and grading, a Haiku-class model for cheap jobs like tagging and short feedback. Never hard-code a model name anywhere else.

### Environment variables
| Name | Where | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser + server | no (RLS protects data) |
| `SUPABASE_SECRET_KEY` | **server only** | **yes** |
| `ANTHROPIC_API_KEY` | **server only** | **yes** |
| `AI_MONTHLY_BUDGET_CENTS` | server only | no (US cents; AI stays paused if unset) |
| `AI_GATEWAY_API_KEY` | **server only** | **yes** (not set; only for open models, which are off: `docs/OPEN-MODELS.md`) |
| `STRIPE_SECRET_KEY` | **server only** | **yes** (test key only; payments are off unless all three Stripe settings are set) |
| `STRIPE_WEBHOOK_SECRET` | **server only** | **yes** |
| `STRIPE_PRICE_ID` | server only | no (Premium's monthly price in Stripe, `price_...`) |

- Anything without the `NEXT_PUBLIC_` prefix must never be imported into a Client Component.
- Real values live only in `.env.local` (git-ignored) and in Vercel → Settings → Environment Variables. `.env.example` lists the names with no values.

---

## 3. Folder layout (target)

```
src/
  app/                    # routes
    login/, auth/         # login, auth callback
    student/              # student dashboard, notes upload, checkpoint, daily review
    mentor/               # sources, topic review, question bank, notes overrides, student overview
    parent/               # read-only progress
  lib/
    supabase/             # client.ts, server.ts, proxy helper
    ai/                   # the only place that calls Claude: models.ts, client.ts, prompts/, safety.ts, budget.ts
    srs/                  # FSRS wrapper, daily queue, topic stages, config (pure functions + tests)
    extraction/           # PDF text extraction and splitting (no AI)
  components/
supabase/
  migrations/             # every schema change is a migration file
docs/
  ROADMAP.md
```

---

## 4. Data model (V1 sketch — migrations are the source of truth)

Built:
- `profiles` — id (= auth user id), role (`student` | `mentor` | `parent` | `admin` | `tutor`; tutors are switched off: `TUTORS_OPEN` in `src/lib/tutors/rules.ts`, roadmap job B), display_name, year_level, tier (`free` | `premium` | `mentor`, only used for students; set by an admin on the People page), exam_questions (may be shown VCAA past exam questions; off for new accounts, set by an admin), guardian_consent_at, agrees_for_self, self_agreed_at
- `student_links` — student_id, linked_user_id, relationship (`mentor` | `parent` | `tutor`). A tutor reads what a parent reads (progress, cards, review logs, subjects), never notes, quiz attempts, explanations or flags.
- `student_subjects` — student_id, subject_id. Which subjects a student is enrolled in. Students can only read their own subjects and those subjects' approved topics (RLS, `private.visible_subject_ids()`); parents, mentors and admins read all. Read: the student, linked adults, admins. Written only by server code (the admin's People page).
- `subjects` — code (e.g. `CHEM34`, `MATH8`), name, current_study_design_version, level_label (e.g. "Units 3 and 4"), grouping_label ("Area of study" / "Strand"), scope_note (which part of the curriculum document to use, told to the AI), curriculum_code_prefix (optional, e.g. `VC2M8`). Added by SQL for now (no admin screen yet).
- `source_documents` — subject_id, type (`syllabus` | `textbook` | `examiner_report` | `past_exam` | `notes`), title, year, study_design_version, storage_path, status (`uploaded` | `extracted` | `failed`), uploaded_by. **Mentors only.**
- `chunks` — document_id, seq, heading, page_start/page_end, text, source_rank, study_design_version, is_current. **Mentors only.**
- `chunk_objectives` — chunk_id, objective_id
- `objectives` — **one row per topic**: subject_id, unit, area_of_study (the group: area of study or strand), code (`T01`, `T02`, …), title, statement, key_points (text[], curriculum dot points word for word), locked (keep in order), dot_point_text (old, unused), sort_order, status (`draft` | `approved` | `retired`), approved_by, approved_at. Students/parents see approved only; approved topics are retired, never deleted. The mentor screens are at `/mentor/objectives` (labelled "Topics").
- `topic_parts` — objective_id (topic), code (`T04.3`), title, description (Study Club's own words), sort_order, status (`draft` | `approved` | `retired`). The small parts of a topic, for the parts map. Read with the topic (approved parts of topics the person can see); written by the admin only. Drafts: `docs/drafts/chem34-parts.json`.
- `question_parts` — question_id, part_id, position (1 = main part, 2 = also tests). Which parts each question tests. Admins only, like `questions`; scores reach students and parents through server code. Drafts: `docs/drafts/chem34-question-parts.json`.
- `objective_prereqs` — no longer used for ordering (topics use sort_order); kept until a later clean-up.
- `ai_usage` — user_id, purpose, model, host (the company that ran it, `anthropic` by default; migration `20261224160000_ai_usage_host`, waiting for Nimesh's yes), input_tokens, output_tokens, cost_cents, created_at

- `questions` — subject_id, objective_id (topic; null until a mentor picks one if the AI couldn't), source_document_id, source_ref (e.g. "Section B Q5c"), source_seq, kind (`mcq` | `numeric` | `short` | `extended`), context (shared stem of a multi-part question), stem, options (jsonb, MCQ only), answer (jsonb: `correct_option` / `value`+`unit`+`tolerance_pct` / `model_answer`+`marking_points`; `ai_suggested: true` when the AI worked it out without a marking guide, cleared when a mentor saves), marks, needs_figure, figure_page, figure_path, state_pct (past exams: % of all VCE students who got full marks, null if unknown), study_design_version, is_current, status (`draft` | `approved` | `retired`). **Mentors only**; students get questions through server code (M4). Approving needs a topic. Screens: `/mentor/questions`.

- `topic_progress` — student_id, objective_id, stage (`locked` | `notes_in` | `checkpoint_passed` | `practising` | `secure` | `explained`), notes_accepted_at, checkpoint_passed_at, secure_at. Read: the student, linked mentors/parents, admins. **Written only by server code** (admin client) so stages can be trusted.
- `notes_submissions` — student_id, objective_id, photo_paths (private `notes` bucket, `<student_id>/<uuid>.jpg`), status (`checking` | `accepted` | `needs_more` | `failed`), ai_result (jsonb: per key point yes/partly/no, feedback, readable, is_study_notes), decided_by (`ai` | `mentor`), decided_by_user, decided_at, photos_deleted_at. Read: the student, linked mentors, admins (not parents). Written only by server code. Screens: `/student/topics/[id]`, `/mentor/notes`.

- `checkpoint_attempts` — student_id, objective_id, question_ids (uuid[], order shown), status (`open` | `marked`), results (jsonb per question: response, correct, feedback, correct_answer, `ms` = answer time), score, total, passed, created_at, marked_at. Read: the student, linked mentors, admins. Written only by server code. Screen: `/student/topics/[id]/checkpoint`.
- `safety_flags` — student_id, source (`checkpoint` | `notes` | `review` | `explain`), source_id, reason, created_at, reviewed_by, reviewed_at. Read and mark reviewed: linked mentors and admins (shown on `/mentor`). Written by server code when the AI's `concern` flag is set.

- `explanations` — student_id, objective_id, body (what the student wrote), feedback (jsonb, the AI's comments), key_points (jsonb: per key point yes/partly/no, null if the AI declined), passed, created_at, text_deleted_at (body and feedback are emptied after 30 days). Read: the student, linked mentors, admins (not parents). Written only by server code. Screens: `/student/topics/[id]/explain`, `/mentor/explanations`.

- `cards` — student_id, question_id, objective_id (the question's topic, for "Secure"), FSRS fields (due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state 0–3, last_review), added_from (`checkpoint_pass` | `checkpoint_wrong`). One per student per question. Read: the student, linked mentors/parents, admins. **Written only by server code** (the schedule decides "Secure").
- `mentor_waitlist` — email (a parent's, never a student's), year_level, subjects, need, price_band, variant, source, first_page, consent_at, consent_text. Public form, written by server code after checking; read by admins only; deleted when they leave or after 12 months (every day by itself: `/api/clean-up`, timed in `vercel.json`).
- `marketing_counts` — day, page, variant, source, event (`visit` | `view` | `form_start`), n. Daily totals only, nothing about a visitor. Read by admins only. Screen for both: `/mentor/marketing`.

- `review_logs` — card_id, student_id, rating (1–4), correct (auto-marked only), the schedule before the review, answer_ms (answer time, null if unknown), reviewed_at. No typed answers are stored, so parents can see activity. Read and written like `cards`. Screen: `/student/review`.

- `app_feedback` — user_id, area (part of the app, in words), page (path), spot (jsonb: label of what was tapped, x and y from 0 to 1, screen width and height; null for the whole page), device (e.g. `iPhone, Safari`), body, status (`new` | `planned` | `doing` | `done` | `not_now`), reply, created_at, answered_at. Suggestions about the app itself, not about questions. People add and read their own; admins read all, move them and reply (column grants: a sender can't set the status, an admin can't change the words). Mentors and parents can't read a student's. Written with the user's own session. Screens: the Feedback button on every page, `/feedback`, `/mentor/feedback` (board).

- `invite_links` — student_id, code. Each student's own link for inviting friends (`/join/<code>`). Read: the student, admins. Written by server code.
- `referrals` — inviter_id, friend_id (one per friend), friend_started_at, then two rewards for the inviter: friend_studied_at, reward (`days` | `credit` | `none`), rewarded_at for studying; friend_paid_at, paid_reward, paid_rewarded_at for paying. Admins read; the inviter only gets a count, from server code. `reward_days` — student_id, ends_at: Premium from an invite, until then. Read: the student, admins. Both written by server code only (migration `20261224170000_invite_rewards`, applied 24 December 2026; the second reward came with `20261224180000_invite_rewards_two_kinds`).
- `join_requests` — email, display_name, year_level (10 to 12), subjects (codes), invited_by (null without a friend's link), user_id (the empty log-in made for them), agreed_at, created_at. People who haven't typed their email code yet. Admins read; server code writes. Becomes the account when they type it (`finish_joining`), or is deleted after 7 days with the log-in. Screens: `/join`, `/join/[code]`.

- `subscriptions` — student_id (one per student), payer_id (a linked parent, or the student), stripe_customer_id, stripe_subscription_id, status (Stripe's word), paid_until, ending, payment_failed_at, last_refund_at, last_dispute_at, free_subject_id, updated_at. Copied from Stripe by server code only; the student, linked parents and admins read. No card details, names or emails. Screens: `/parent/plan`, `/student/plan` (roadmap job A, test mode).
- `stripe_events` — id, type, handled_at. Stripe messages already handled, so each is handled once. Server code only.

- `deletion_requests` — student_id (one open request per student), requested_by, created_at. A linked parent asks for their child's account to be deleted, and can take it back; admins see it and close it. Asking deletes nothing. Written with the parent's own session. Screens: `/parent`, `/mentor/people`.

- `question_flags` — student_id, question_id, reason (`answer` | `marking` | `confusing` | `missing` | `off_course` | `other`), note, place (`quiz` | `results` | `review`), status (`open` | `fixed` | `no_change`), reply, created_at, resolved_at. A student's flag on a question's content. Students add and read their own, only for questions in their quizzes or deck (RLS), one open flag per question; linked mentors and admins read them and record the decision (column grants). Not parents. Written with the user's own session. Screens: the flag on each question, `/feedback` (student), `/mentor/flags`.

---

## 5. Content rules

### 5.1 Source hierarchy (highest wins when sources disagree)
The "syllabus" is the document that defines the topics. It depends on the subject.

**VCE subjects (pilot: Chemistry Units 3&4)**
1. VCE study design (current version): defines the topics and key points
2. VCAA examiner reports (and marking guides)
3. VCAA past exams
4. Textbook, school tests, mentor notes

**Years 7–10 (e.g. Year 8 Mathematics)**
1. Victorian Curriculum 2.0 for that subject and level: defines the topics
2. The class textbook (explanations, exercises, chapter reviews)
3. School tests and mentor notes

### 5.2 Versioning
- Every source document and chunk is tagged with the `study_design_version` it belongs to.
- Content from an older study design is `is_current = false` and **excluded from retrieval by default**. A mentor can re-include a specific item if it's still relevant.
- Past-exam questions from an older design (for Chemistry 3&4: before 2024) are flagged `is_current = false` and excluded by default. A mentor can re-include one that still fits the current design.

### 5.3 Question bank
- Mentors and admins upload tests and past exams (PDF), ideally with their marking guide or examiner report.
- The AI splits each paper into individual questions (multi-part questions become one question per part, keeping the shared stem), pairs each with its answer from the marking guide or report, and tags each with topic, kind, marks, source and study design version. Everything is saved as `draft`.
- A mentor reviews and approves questions in bulk (approve all / approve one / edit / retire), the same way topics are approved.
- **Figures:** questions that need a diagram, graph or table are flagged; the figure is saved as an image (private storage) and shown with the question.
- The checkpoint and daily review only ever use `approved`, `is_current` questions.
- Send the AI the smallest useful context: one paper (or one section of a long paper) at a time, never a whole textbook.

### 5.4 Approval and marking
- AI-generated topics and questions start as `draft`. **Students only ever see `approved` items.**
- Marking: multiple-choice and numeric answers are marked by code (numeric with a tolerance). In the **checkpoint**, short written answers are marked by the cheap AI model against the approved model answer and marking points. In the **daily review**, written answers are self-rated after seeing the model answer; the AI checks one only when the student asks, and its suggested rating is only a suggestion.
- When the AI marks or checks notes, it must stay within the approved key points, questions and answers. If it can't decide, it says so and suggests asking a mentor. It doesn't make up content.

### 5.5 Copyright
- The textbook PDF is the publisher's copyright, and VCAA documents are VCAA copyright. Keep them in **private** Supabase Storage for club members only. Never share them outside the club.
- Never paste long passages of the textbook into prompts or show them to students wholesale.
- **Never commit source documents to the git repo.** Never make them publicly reachable.

---

## 6. Privacy, child safety and AI rules

Students are minors. These rules are not optional, and they apply to every feature.

### 6.1 Data minimisation
- Store a display name (first name is fine), email, year level and role. **No** date of birth, address, phone number, school ID or photos of people.
- **Notes photos** are the one exception for images: photos of handwritten notes only. The upload screen asks students not to include faces, names or anything personal. They live in a **private** `notes` bucket, are visible only to the student, their mentors and admins, and are **deleted 30 days after the notes are decided**; only the AI's result (covered/missing key points) is kept.
- Prompts sent to Claude must **not** contain student names or emails. Use internal IDs only.
- Do not log student responses, prompts or AI outputs to the console or to Vercel logs. Store them only in the database, protected by RLS.
- No third-party analytics, ad, or tracking scripts.

### 6.2 Row-level security (RLS)
- **Every table has RLS enabled, with policies written in the same migration that creates the table.** A PR that adds a table without RLS policies must not be merged.
- **Explicit GRANTs are required.** Our Supabase project has "automatically expose new tables" turned **OFF**, so a new table is not reachable through the API until it is granted. Every migration that creates a table must, in the same file:
  1. `alter table ... enable row level security;`
  2. create the policies;
  3. `grant` only the privileges needed (e.g. `select, insert, update, delete`) to the `authenticated` role.
  - Grant to `anon` **only** if logged-out users truly need it (almost never in this app), and say why in a comment in the migration.
  - GRANTs decide *whether* a role can touch the table at all; RLS policies decide *which rows*. We need both.
- Students: read their own topic progress, notes submissions, cards and review logs (server code writes them), upload to their own folder of the `notes` bucket; read approved topics. Questions reach students only through server code, one at a time.
- Mentors: read their linked students' data only; override notes decisions; answer their students' question flags. Topics, questions, figures and source documents are for admins only (19 Dec 2026).
- Parents: read their linked students' **progress summaries** (topic stages, number of questions right per topic, activity). By default they do not see full free-text responses. *(Decision to confirm with the family.)*
- The `SUPABASE_SECRET_KEY` (bypasses RLS) is used only in server code for admin jobs: invites, ingestion, usage logging, and trusted results users may read but not write (topic stages, notes decisions), always after checking who is asking. Never use it where the user's own session would do.

### 6.3 AI safety (Anthropic requirements for products used by minors)
- The UI clearly says marking and notes checks are done by **an AI, not a person**, on the student screens and in the onboarding.
- Every Claude call goes through `src/lib/ai/client.ts`, which:
  - adds the child-safety system prompt (`src/lib/ai/prompts/safety.ts`) and any child-safety prompt Anthropic provides;
  - keeps the AI on-topic (school study only) and age-appropriate;
  - checks the monthly budget **before** calling and records usage **after** (`ai_usage`);
  - returns structured output (JSON) for grading.
- If a student's message suggests distress, self-harm or risk of harm: the tutor responds supportively and briefly, gives Kids Helpline (1800 55 1800) and Lifeline (13 11 14), does not continue tutoring in that turn, and creates a `safety_flags` row for a mentor to review.
- A public privacy page describes what is collected, that AI processing happens via Anthropic's API (which may process data outside Australia), how to request deletion, and our child-safety approach.

### 6.4 Spend control
- Hard monthly cap from `AI_MONTHLY_BUDGET_CENTS`. When it's reached, AI features show a friendly "paused until next month, ask a mentor" message. Non-AI features keep working.
- Also set a spend limit in the Anthropic Console as a backstop.
- Each student also has their own monthly AI limit, set by their tier (`src/lib/tiers.ts`).
- Per-student daily cap on AI calls (default 150) to catch loops and bugs.

---

## 7. Workflow rules (for both humans and Claude Code)

- **Never commit directly to `main`.** Every task: pull `main` → new branch → small change → pull request → review → merge.
- Branch names: `feat/short-name`, `fix/short-name`, `chore/short-name`.
- One task per branch. Keep PRs small (ideally under ~300 lines changed). Merge within a day or two.
- **Pull before you start:** `git checkout main && git pull`, then branch.
- Split by area to avoid conflicts. Before starting, say which area you're working in.
- Before opening a PR, run: `npm run lint`, `npm run build` and the tests. All must pass.
- Each PR description says: what changed, how to test it on the Vercel preview link, and any new env vars or migrations.
- Schema changes: only via new files in `supabase/migrations/`. Never edit an old migration that's already merged.
- How a migration is applied (current practice, CLI not linked yet):
  1. Write the file as `supabase/migrations/<YYYYMMDDHHMMSS>_<name>.sql` (tables + RLS + policies + grants together).
  2. Test it against a local Postgres with stub `auth` schema and roles, including RLS checks per role.
  3. After the PR is approved and **before merging**, run it in the Supabase SQL Editor inside `begin; … commit;`, and in the same transaction record it:
     `insert into supabase_migrations.schema_migrations (version, name) values ('<YYYYMMDDHHMMSS>', '<name>');`
     (This keeps the history compatible with `npx supabase db push` if we link the CLI later.)
  4. Then merge. (One database serves previews and production for now, so code that needs a new table only works once it's applied.)
- **Never commit:** `.env*` files with values, API keys, student data, the textbook, or VCAA documents.
- Ask before adding a new npm dependency, and explain why it's needed.
- Prefer simple, readable code over clever code. Two beginners maintain this.
- When unsure about a product decision, stop and ask rather than guess. Record the answer in section 9.

### Who decides what (Nimesh's standing rules, 18 Dec 2026)
Claude builds in large chunks; Nimesh reviews once a day. `docs/ROADMAP.md` is the only to-do list: work from the top.

**1. Claude decides and merges alone**, once lint, tests and the production build pass:
- notes and documents, except the safety and privacy rules (sections 5.5 and 6) and this section;
- tests, and fixes to them;
- small fixes: one fault, under about 100 changed lines, no new feature, and nothing from group 3.

Marketing has its own list of what AI may do alone, what waits and what it may never claim: `docs/MARKETING.md` (Nimesh, 19 Dec 2026: AI may run headline tests and publish guides on our own site without asking).

How to build something, names, layout, wording on screen and the order of steps inside a job are Claude's to choose. Write down any choice Nimesh might have made differently.

**2. Waits for the daily review** (ready as a pull request, with a Vercel preview link):
- new features, and anything that changes how students learn, are marked or are scored;
- new topics and questions: kept as drafts in files until approved, then loaded;
- larger fixes, changed product rules, and new packages;
- a change in the order of the roadmap.

**3. Always needs Nimesh's clear yes for that one thing**, however small it is:
- student safety rules and safety prompts, the privacy page, or what data is kept or who can see it;
- log-ins, accounts, roles and row-level security;
- the live database: migrations, loading or changing content, fixing data;
- deleting anything (code that a pull request removes is fine);
- spending money, changing a plan or a spending limit, or a new outside service;
- messages to anyone, and anything published outside this repo;
- copyright: using VCAA, Edrolo or other people's material in a new way;
- changes to this section.

**How a run works**
- One branch and one pull request per job. Test each one, including at phone width (375 px). Say what wasn't tested.
- If a job gets stuck, or something blocks it, note why in the roadmap and start the next one. Don't work around a block.
- Merge only after a "yes" that names the pull request, unless it is in group 1. After merging, check the live site still opens, and undo the merge if it doesn't.
- The only account used for testing is Test Student, Test Parent or Test Mentor.
- **Daily report:** 6:30 am Melbourne time, in the Claude chat with a phone alert and by email to Nimesh only. What was built, what was and wasn't tested, choices made, money spent this month, and a numbered list of approvals.
- **Money:** everything together stays under **A$100 a month**. Report it if it's heading over A$80.

### Commands
```
npm run dev        # local app at http://localhost:3000
npm run lint
npm run build
npm test           # once tests are set up
```

---

## 8. Definition of done (V1 features)
- Works on phone width and iPad.
- RLS policies exist and were tested with a student account, a parent account and a mentor account.
- No secrets or student data in code, logs or the PR.
- Every AI call is logged in `ai_usage` and respects the budget.
- The Vercel preview link was checked by the other person before merging.

---

## 9. Decisions log
- Hosting in Sydney regions (Vercel `syd1`, Supabase `ap-southeast-2`).
- No local LLM / Mac mini.
- ~~Invite-only~~ (open to 16 and over since 24 December 2026, below), email login.
- ~~V1 = Year 8 Mathematics~~ (Nov 2026, superseded 27 Nov 2026 below).
- **27 Nov 2026: new learning design.** The app covers any Victorian high school subject (Years 7–12). **Pilot subject: VCE Chemistry Units 3&4** (study design 2024–2027; 2027 is its last year). Year 8 Mathematics comes next.
- Subjects are split into **10–20 topics** (stored in `objectives`), each with key points. Topic order = study design order; no prerequisite graph.
- Student flow: **notes photos unlock a topic → checkpoint quiz (100%, fresh random draw each attempt, no wait between attempts) → daily spaced-repetition review → Feynman voice explanation (later)**. This replaces the old diagnose → teach → explain-back loop and the 0–4 mastery score with decay.
- **Spaced repetition: FSRS via `ts-fsrs`** (MIT), scheduling individual questions, mixed across topics, with a daily cap. Dependency approved by Nimesh; add it in the PR that builds the review step.
- Question bank is built from uploaded tests and past exams: AI extracts and tags questions, mentors approve in bulk.
- Daily review written answers are self-rated (an optional AI check since 19 Dec 2026, below); checkpoint short answers are AI-marked (cheap model, one call per attempt) against the model answer.
- Checkpoint uses only `mcq`, `numeric` and `short` questions, and a question that needs a figure only once its figure is added (extended answers are too harsh for a 100% gate; they go to daily review). Needs at least 5 eligible questions; draws up to 8, avoiding the last attempt's. Numeric answers accept units and "2.5 x 10^-3" style. Answers are shown after marking. Rules: `src/lib/checkpoint/rules.ts`.
- Passing a checkpoint sets the stage to `checkpoint_passed`; the review deck then moves it to `practising` and creates cards from checkpoint attempts (including wrong answers).
- **15 Dec 2026: daily review built** (`src/lib/srs/`, `/student/review`). One shared job, `ensureDeck` (runs after every checkpoint and when the student opens their home or review page), adds a card for every question a checkpoint got wrong, and for every reviewable question of each topic past its checkpoint (including questions approved later), and moves `checkpoint_passed` topics to `practising`. MCQ/numeric: right = Good, wrong = Again. Written: student sees the model answer and picks Again/Hard/Good/Easy; anything they type stays in the browser. Queue: cards already started today that are due again first, then due reviews (most overdue first), then new cards taking turns between topics; limits count different cards per Melbourne day. Cards and logs are written only by server code (not by the student's session as first planned) so "Secure" can be trusted. Parents and mentors see review activity (cards today, cards and days this week), not answers. Tests: `npm test` (Node's built-in test runner, no extra dependency; `allowImportingTsExtensions` in tsconfig so `src/lib/srs` imports `./config.ts`).
- Notes photos: AI decides, mentor can override; photos deleted 30 days after the decision. Pass rule: at least 80% of key points covered ("partly" counts half), readable, and actually study notes (`src/lib/notes/decide.ts`). Photos are shrunk to 1,600 px JPEG in the browser before upload. Old photos are deleted every day by `/api/clean-up` (since 24 Dec 2026, with explanation text, join requests and waitlist sign-ups), and whenever notes are submitted or decided.
- ~~Students see every subject that has approved topics.~~ **17 Dec 2026: students are enrolled in subjects** by an admin on the People page (at least one when they're added; can be changed later). Taking a subject away hides it but keeps the progress. Migration `20261217140000_student_subjects`.
- Trusted results (topic stages, notes decisions) are written by server code with the admin client after checking the caller; the API gives users read-only access to them.
- Speech-to-text provider for the Feynman step: decide later.
- Retrieval by tag; pgvector/embeddings deferred.
- English 3&4 is skills-based (text response, argument analysis, writing), not knowledge dot points. It will need its own objective and grading design before we build it.
- **Public GitHub repo** (free branch protection + free Vercel collaboration). Because the code is public: no secrets, student data, real names or VCAA documents in the repo, ever.
- **15 Dec 2026:** added **VCE Mathematical Methods Units 3&4** (`METH34`, study design 2023–2027). VCAA's Mathematics study design is one combined document (Foundation, General, Methods, Specialist), so upload only the Methods Units 3 and 4 pages as the syllabus; the scope note also tells the AI to ignore the rest.
- **17 Dec 2026:** added **VCE Psychology Units 3&4** (`PSYC34`, study design 2023–2027; VCAA's Notice to Schools 23 of 19 Feb 2024 has it ending 31 December 2027, so it covers Units 3&4 in 2027).
- **17 Dec 2026:** added **VCE Biology Units 3&4** (`BIOL34`, study design from 2022, version 1.2). VCAA has taken the end dates off its study designs and has announced no new Biology design, so the 2022 one is used for 2027 (Nimesh's decision). If VCAA publishes a new one, check it before adding more content.
- *(open)* What parents can see (summaries only vs full responses).
- **15 Dec 2026: Supabase stays on the Free plan until January 2027, then upgrades to Pro** (no inactivity pausing, 7 days of daily backups). Until then the project can pause after a week without use.
- **15 Dec 2026: Anthropic Console monthly spend limit set to US$30** (backstop to `AI_MONTHLY_BUDGET_CENTS`).
- Login: one-time email code (8 digits as set in Supabase; the app accepts 6 to 10), no magic links. Emails sent via Resend from `studyclub@mail.piyatissa.com` (Supabase custom SMTP). Code verified with `verifyOtp({ type: "email" })`.
- No `invites` table: an admin creates people directly (People page); who agreed is stored on the student's profile (required by a CHECK constraint; 16 and over, see 19 Dec 2026).
- Light theme only for V1.
- **Topics are set up once a year per subject** (new curriculum/textbook upload → extract → AI proposes → mentor reviews and approves). So the review screen is deliberately simple: edit, delete drafts, approve one or all, retire. No merge/split tools: edit, delete or propose again instead.
- Source PDFs upload straight from the mentor's browser to the private `sources` bucket (Vercel can't take requests over ~4.5 MB); a server action then checks the file and records it.
- Source documents and chunks are readable by mentors/admins only, so students can never page through the textbook or exams.
- **15 Dec 2026: notes step switched off for now.** Students can take any open topic's checkpoint without sending notes first (`NOTES_REQUIRED = false` in `src/lib/progress/stages.ts`; one shared rule in `src/lib/progress/access.ts`). The notes code, tables and mentor screen stay, so it can be switched back on. Passing a checkpoint upserts the `topic_progress` row (it may not exist yet).
- **15 Dec 2026: CHEM34 topics.** 20 approved topics. Rather than one topic per dot point group, T11 combines formulas/naming/properties, and **T20 'Scientific investigation and data analysis'** was added by hand from Unit 4 AoS 3 key knowledge (the AI is told to skip investigation dot points, but exams test these skills).
- **15 Dec 2026: question bank loaded by Claude, not the in-app extractor** (the 2024 and NHT papers were scanned PDFs with no text). Questions are inserted as drafts with `source_document_id` null and `source_ref` naming the source (e.g. `VCAA 2024 Section B Q5a`, `Edrolo Ch4 4A Q12a`); answers come from VCAA examiner reports or the textbook's worked answers. Voided VCAA questions are left out. Questions that need a diagram are flagged `needs_figure` (kept away from students until their figure is added).
- **15 Dec 2026: figures built.** Private `figures` bucket (images, 5 MB, path `<question_id>/<uuid>.<ext>`): mentors and admins upload, read and delete; students get a 1-hour signed link made by server code only for the question they're shown; parents get nothing. Mentors add a figure on the question's page by choosing an image or pasting a screenshot (big images are shrunk to 2,000 px in the browser). A question with `needs_figure` reaches students (checkpoint and daily review) only once `figure_path` is set. The question bank can filter "only questions waiting for a figure". Helpers: `src/lib/figures.ts`, `src/components/question-figure.tsx`.
- **17 Dec 2026: area of study headings on topic lists.** The student home page and the mentor Topics page group topics under headings such as `Unit 3 · Area of study 1: …`, and topic pickers in the question bank are grouped the same way. Individual questions don't show a label (Nimesh's choice). Areas are numbered within each unit by topic order; where an area runs across units (Methods) or there are no units (strands), the name is shown without a number, because our order isn't the official numbering. Helper: `src/lib/areas.ts`.
- **17 Dec 2026: daily review waits for the student.** After an answer, the result stays on screen until the student presses "Next card" (Nimesh's choice); a typed answer stays next to the model answer. So the review actions must not call `revalidatePath` (it re-renders the page and skips the result).
- **17 Dec 2026: every written quiz answer must really be marked.** When one answer showed distress, the AI skipped the others and they counted as wrong. Now each answer is marked on its own, unmarked ones are asked for once more, and an answer the AI never marked is not treated as wrong: the student is asked to submit again (or, if there is a safety concern, the results show with that answer labelled as not marked). Helper: `src/lib/checkpoint/mark-written.ts`.
- **17 Dec 2026:** dates on screen are always Melbourne time (`src/lib/dates.ts`; the server runs in UTC). Questions with a figure say "the figure", not "the exam paper".
- **17 Dec 2026: progress dashboard** for students (on their home page `/student`, not a separate page: Nimesh's choice) and parents (`/parent`), same component (`src/components/progress-dashboard.tsx`). Subjects and areas of study open and close; the browser remembers which (`src/components/collapsible.tsx`). Complete = checkpoint passed. Question score = each question once, by its latest answer (quiz or daily review; self-rated Good/Easy counts as right). "Needs practice" = under 60% with 5+ questions tried (`src/lib/progress/scores.ts`). Parents can't read quiz attempts, so server code counts them with the admin client and returns numbers only, never answers.
- **17 Dec 2026: daily review is per subject** (Nimesh's choice; it was one review mixed across subjects). The student starts each subject's review from the home page (`/student/review?subject=CHEM34`). **Sessions of 10 questions, as many as they like**, replace the old daily limits (30 cards, 10 new). Every answer counts, including a missed question that comes round again. Stopping halfway and coming back the same day carries on with that session. `queuesBySubject` and `reviewSession` in `src/lib/srs/queue.ts`.
- **17 Dec 2026: formulas are formatted on screen, not in the database.** Questions stay as plain text (`CO2`, `SO4^2−`, `g^-1`, `e^(−x)`); `<Science text={…} />` (`src/components/science.tsx`) shows subscripts and superscripts. Rules and tests: `src/lib/science/format.ts`. If something isn't clearly science (e.g. `C2`, `P1`) it's left alone. A student's own answer is shown exactly as typed. Fractions and roots still show on one line.
- **17 Dec 2026: no email alerts for safety flags** (Nimesh's decision). Flags show on the mentor page (`/mentor`) only; don't add email or other notifications for them.
- **17 Dec 2026: new textbook-based questions are original, not copied.** For each Edrolo question, Claude writes a new one that tests the same skill at the same level, with its own scenario, numbers, wording and answer. Students see the whole question in the app and don't need the book. Saved as drafts with `ai_suggested: true` (the answers aren't from a marking guide) and `source_ref` like `Original T05, modelled on Edrolo 3F Q10`; a mentor checks and approves them. The earlier 92 questions taken from the Edrolo book (chapters 4 and 11) were retired and then deleted on 17 Dec 2026 at Nimesh's request, and each has an original replacement. Never load questions word for word from a textbook. Trial set (lessons 3E to 3G and the matching chapter 3 review questions, 111 questions) approved by Nimesh 17 Dec 2026. The rest of Unit 3 (chapters 1, 2, 3A to 3D, 5 and 6, 296 questions) was also approved that day. So was Unit 4 (chapters 7 to 10 and 12, 186 questions). After the trial set, a multi-part question usually became one to three questions, not one per part. Spectra are given as lists of peaks, so no figures are needed. Chapter reviews other than chapter 3's were left out because they repeat the lessons' skills.
- **17 Dec 2026: question difficulty, student ratings and ranking** (`src/lib/ratings/`). Chess-style (Elo), worked out from the saved answers each time a page opens; nothing is stored, so changing a rule re-rates everything. Only a student's **first** try at each question counts; self-marked written answers and unmarked quiz answers don't. Questions start at a rule-based difficulty (1 to 5, no AI) and count as "from results" after 20 tries. Students start at 1000 and get a rating after 30 tries. **Who sees what (Nimesh's choice):** the ranking (`/mentor/ranking`) is for mentors (their linked students) and admins only; each student sees only their own rating, on their home page; parents' pages show neither.
- **17 Dec 2026: answer times and improvement.** The browser times each answer (not while the tab is hidden); over 10 minutes is ignored. In the quiz, the time goes to the question on screen (one at a time since 18 Dec 2026; before that, quiz times were approximate). Improvement compares the first and latest answers to the **same** questions (5 or more repeated): share right, and usual multiple-choice time. Speed never changes a rating. No times exist for answers before this release.
- **17 Dec 2026: state results set the starting difficulty of past exam questions.** `questions.state_pct` holds the percentage of all VCE students who got full marks, from VCAA's external assessment reports (158 CHEM34 questions, 2024 and 2025; NHT reports give no percentages). The average VCE student counts as 1000. Everything else keeps the rule-based estimate.
- **17 Dec 2026: follow VCAA's assessor reports when writing or checking chemistry questions.** The rules students lose marks on: say how pressure is increased (an inert gas causes no shift); write oxidation numbers as +3, not 3+; quote energy released without a minus sign, but ΔH with one; give units and states; a KMnO4 end point is the first permanent purple, not pink; averaging reduces the *effect* of random errors, not the errors; enzymes are denatured, yeast isn't "killed"; don't extrapolate a calibration curve; a melting range's width shows purity and its closeness to the known value shows identity.
- **17 Dec 2026: BIOL34 topics.** 20 approved topics, key points copied word for word from the study design (version 1.2). **T20 'Scientific investigation and data skills'** comes from Unit 4 AoS 3, plus two points from the key science skills (calculations and bioethics). Three Unit 4 AoS 3 points are left out because they're assessed at school: logbook, poster conventions, and the findings of the student's own investigation.
- **17 Dec 2026: BIOL34 past exam questions.** Diagrams are described in words wherever that is accurate. MCQs where VCAA accepted two answers are left out, because the app marks only one (2024 Section A Q38; 2025 Section A Q4 and Q22). NHT reports give no percentages, so `state_pct` is empty there.
- **17 Dec 2026: BIOL34 textbook-based questions** follow the chemistry rule (original, not copied): Nimesh asked for parallel questions based on the exam-style questions in Edrolo VCE Biology Units 3&4. Extra ones cover the skills the assessor reports show are weak.
- **17 Dec 2026: follow VCAA's assessor reports when writing or checking biology questions.** Reports: 2024, 2025 and both NHT.
  - *Answering the question:* restating the stem gets no marks ("reduces the spread", "enzymes catalyse reactions"). Use the scenario, not a prepared answer. "Contrast" means differences only; "compare" needs both things named.
  - *Genes and proteins:* the trp repressor binds to the operator, not the promoter. Repression stops transcription starting; attenuation stops it early. RNA polymerase transcribes, ribosomes translate. The proteome is all the proteins an organism makes. Vesicles fuse with the plasma membrane, not a cell wall.
  - *DNA tools:* ligase forms phosphodiester bonds (not hydrogen bonds). Insulin A and B genes go into separate plasmids. sgRNA guides, Cas9 cuts next to a PAM. DNA moves to the positive electrode; smaller fragments go further. All transgenic organisms are genetically modified; a gene from the same species doesn't make an organism transgenic.
  - *Enzymes:* say that the substrate binds a complementary active site and that activation energy is lowered. The active site belongs to the enzyme. Coenzymes assist enzymes; they aren't catalysts.
  - *Photosynthesis:* name Rubisco as what binds O2 or CO2. Rising photorespiration is not denaturation. Plants "fix" CO2, not "take it up". C4 separates the steps between mesophyll and bundle sheath cells; CAM separates them by time. Light isn't a molecule. "Increased" photosynthesis isn't the same as "more efficient".
  - *Respiration:* the electron transport chain makes 26 or 28 ATP; actual yields vary. Fermentation is always anaerobic (never "aerobic fermentation") and happens in the cytosol. Yeast still ferment when oxygen is present. Say "cellular respiration" or "photorespiration", never just "respiration" for a plant.
  - *Immunity:* antibodies don't kill pathogens; they neutralise, agglutinate or opsonise. They bind antigens on extracellular pathogens, not infected cells. Infected cells show antigens on MHC I; antigen-presenting cells use MHC II. Memory cells don't pass from mother to baby. Natural/artificial and active/passive are separate choices. A booster is the same vaccine; antigenic shift needs a new one.
  - *Disease:* antigenic drift and antibiotic resistance don't create new pathogens; antigenic shift and spread from animals can. Say how a measure stops transmission.
  - *Evolution:* mutation makes new alleles; selection and drift change their frequency. Never write that organisms adapt "in order to" survive. The founder effect is a small group starting a new population with less genetic variation; the bottleneck is different. Speciation answers need isolation, no gene flow, different mutations and selection pressures. For footprints or bones, give a structural difference, not just size.
  - *Skills:* "same volume" or "same distance from the lamp", not "same amount". A limitation of a model is not a limitation of the data. Validity, accuracy, precision, repeatability and reproducibility have fixed meanings. A bioethics answer names the concept and links it to the scenario. Spelling isn't penalised unless it makes another word (stoma/stroma).
- **17 Dec 2026: follow VCAA's assessor reports when writing or checking psychology questions (`PSYC34`).** The rules students lose marks on (2023 to 2025 reports):
  - *Answering:* link every answer to the scenario (a generic answer is capped); give a direction ("increases", not "affects"); give only the number of answers asked for; a comparison must compare the same feature for both things; "evaluate" needs a judgement with a reason.
  - *Research methods:* the population includes every feature being studied, and in random sampling every member of the **population** has an equal chance of selection; correlation never shows cause; repeatability = same conditions, reproducibility = changed conditions; precision is judged by standard deviation; a systematic error affects accuracy; extraneous = could affect the results, confounding = did; a hypothesis needs both levels of the IV, the DV and a direction; a conclusion comes from the data, an implication goes beyond it; a design that compares groups **and** before/after is mixed.
  - *Nervous system:* neurons don't travel, messages do; sweating and heart rate are autonomic responses, not spinal reflexes; write "sympathetic" or "somatic", never "SNS"; the parasympathetic system is dominant in freeze; long-term depression comes from low stimulation, not none; being excitatory or inhibitory doesn't make something a neuromodulator.
  - *Stress and models:* "appraise" and "resources to cope" belong to Lazarus and Folkman, not Selye; judge "explanatory power" against the scenario; context-specific effectiveness is the match between strategy and stressor.
  - *Learning:* the neutral stimulus comes immediately **before** the unconditioned stimulus, repeatedly; say "the sound of the bell", not "the bell"; attention includes noticing the consequence; retention is a "mental representation", not a "mental image"; relief = negative reinforcement, praise = positive.
  - *Memory:* the hippocampus encodes explicit memories (not all long-term memory, and not "hypothalamus"); aphantasia is difficulty forming mental images, not an inability to imagine; for songlines, treat encoding and retrieval separately and don't describe them as a method of loci.
  - *Sleep:* separate affective, behavioural and cognitive effects; proportion is not amount; an EEG measures brain activity, an EOG the muscles that move the eyes, an EMG the body's muscles ("amplitude" and "frequency" are for the EEG only); name the suprachiasmatic nucleus when explaining melatonin; light therapy is in the morning for DSPS and the evening for ASPD; one night without sleep compares with a BAC of 0.10, and 17 hours awake with 0.05.
  - *Wellbeing and phobia:* classical conditioning **precipitates** a phobia, operant conditioning and catastrophic thinking **perpetuate** it; stigma needs the feeling (shame) and its effect on seeking help; mindfulness needs attention **and** acceptance; benzodiazepines need GABA, the effect on the phobia, a strength and a limitation; the cultural determinants are cultural continuity and self-determination.
- **17 Dec 2026: psychology content safety (Nimesh's rules).** Scenarios stay calm and respectful. Questions we write never use self-harm, suicide, abuse or eating disorders, and never ask students about their own mental health. Write about Aboriginal and Torres Strait Islander peoples with care: use the study design's terms and don't invent cultural details.
- **17 Dec 2026: distress rule for quiz marking.** Course answers about stress, anxiety, phobias, sleep or wellbeing, or about a person in the question, don't raise a safety flag. A student describing their own distress or danger, or that of someone they know, still does, even inside a correct answer; if the AI is unsure, it flags. Prompt: `src/lib/ai/prompts/mark-answers.ts`.
- **17 Dec 2026: past exam questions show where they're from** (Nimesh's choice), e.g. `VCAA 2024 NHT · Section A Q12`, in the quiz, its results and the daily review. The label comes from `source_ref`, so refs for past exam questions must start `VCAA <year>`, then `NHT` and `Exam <number>` if they apply. No other question shows where it came from, on student or mentor screens (Nimesh's choice). `source_ref` still records it in the database (e.g. `Original T05, modelled on Edrolo 3F Q10`), so keep filling it in. Helper: `src/lib/exam-label.ts`.
- **17 Dec 2026: Supabase returns at most 1,000 rows at a time**, with no error when there are more (found when CHEM34 passed 1,000 questions). Any list that can grow past that uses `allRows` (`src/lib/supabase/all-rows.ts`); totals are counted in the database (`count: "exact"`). New cards in the daily review come up in paper order (`source_seq`).
- **17 Dec 2026: review timing and Secure changed** (Nimesh's choice). A right answer waits at least a day, even the first time (it used to come back after 10 minutes). A missed card comes back after 10 minutes. Hard on a card still being learned means tomorrow (it used to repeat every few minutes). Secure ends when too many cards are more than 14 days overdue, and ignores retired questions. `refreshDeckStages` (`src/lib/srs/service.ts`) keeps stages up to date: it runs when the student opens the app or answers, and before the parent page and mentor Students page show stages. Passing a quiz still adds the whole topic, and there is no special run-through before the exam: simulations show the questions that don't come back in the last four weeks are ones answered right 3 or more times in a row, or rated Easy (Nimesh's choice).
- **17 Dec 2026: year plan** (dates from Nimesh). Start 1 Jan 2027, every topic done by **30 July**, then only review until **30 October**, 5 study days a week, the same for every subject. The student home page shows what is left today (new questions and reviews), and the progress dashboard (students and parents) shows on track or how many topics behind. Guidance only: it never limits or reorders the review. A topic is done when its checkpoint is passed. New questions are spread over the study days left, at most 20 a day. All dates and rules: `src/lib/progress/plan.ts`; change them there each year.
- **18 Dec 2026: Nimesh's answers on where this is going.**
  - *By 1 January 2027:* five subjects ready (Chemistry, Methods, General Maths, Psychology, Biology), reasons for students to come back, and a better parent section. After that: fix what real use shows, then add subjects.
  - *Who it's for:* paying families in 2027. Nothing is sold until every "before anyone pays" job in the roadmap is done.
  - *Order:* parent section, General Maths, Feynman. **Year 8 Maths is left out** (its uploaded textbook stays where it is).
  - *Money:* A$100 a month in total. *Merging and reports:* see "Who decides what" in section 7.
- **19 Dec 2026: the goal is a business with three tiers** (Nimesh): Free, Premium (AI checks every answer and explains) and a Mentor tier with a waitlist (a real person each week). The plan, costs and order are in `docs/ROADMAP.md`. Nimesh is sorting the publishing rights himself; until they're confirmed in writing, sections 5.5 and "Before anyone pays" still apply. Safety help is never a paid extra.
- **19 Dec 2026: marketing** (Nimesh's choices). The one result is parents joining the **Mentor tier waitlist**; up to A$150 a month, on top of the app's A$100; the page names Nimesh as a dad and doctor, in words he approves. Claude's choices: no cookies or outside analytics, only daily totals; the headline a visitor sees is worked out on the spot and not stored; no emails yet; the look (exercise-book lines, biro blue, red margin, Bitter for headings) is for public pages only. Plan and rules: `docs/MARKETING.md`. **The public pages opened on 24 December 2026** (Nimesh, a week before his planned 1 January; Vercel on Pro): `PUBLIC_PAGES_OPEN` is `true` and migration `20261219120000_marketing` (`mentor_waitlist`, `marketing_counts`) is applied.
- **19 Dec 2026: aiming to charge from 1 January 2027** (Nimesh). The jobs under "Before anyone pays" in the roadmap still come first; which are left is in "Commercial from 1 January" there. The Children's Online Privacy Code was registered on 10 December 2026 and starts in December 2027.
- **19 Dec 2026: original questions only, unless an admin allows more** (`src/lib/question-rights.ts`). VCAA questions need permission for paid use, so `profiles.exam_questions` is off for new accounts and on for students already in the club. Server code leaves out every question whose `source_ref` doesn't start `Original `, in quizzes, the daily review, counts and Secure, so **a question we wrote must have a ref that starts that way** or it never reaches those students. Without VCAA questions every topic in CHEM34, BIOL34, PSYC34 and GENM34 still has at least 9 quiz questions; METH34 was too thin then; since the new questions (below) every topic in all five subjects has at least 16. This doesn't settle the Edrolo-modelled originals (job 14).
- **19 Dec 2026: selling** (Nimesh). The seller is **Geval Pty Ltd, trading as Study Club**. Premium will be **A$20 a month per student, for all subjects** (VCE Units 3/4 only; Nimesh, 23 December 2026), self-service, cancel any time, through Stripe. Billing is built in Stripe test mode (#108, merged 24 December 2026, replacing #91); nothing can be bought for real until Nimesh says yes to live.
- **24 Dec 2026: GST** (Nimesh). Geval Pty Ltd is registered for GST from 1 January 2027 and takes no payments before then (`PAYMENTS_FROM` in `src/lib/billing/rules.ts`). Claude's choices: the A$20 includes GST (A$18.18 + A$1.82), worked out by Stripe Tax; no buy now, pay later, because some payers are 16; if two people pay for the same student, the second is refunded and stopped; a dispute or fraud warning is shown to the admin and changes no tier; when a plan ends, any unpaid bill is cancelled, so nobody pays for a month they won't get.
- **24 Dec 2026: open models are built and switched off** (Nimesh asked for them). Kimi and DeepSeek through Vercel's AI Gateway, with a switch for each use in `src/lib/ai/open-models.ts`; every use stays on Claude until Nimesh has seen the comparison and said yes, and no student's work goes to one until the privacy wording is live and families are told (`FAMILIES_TOLD`). Requests must have zero data retention, no training, and hosts on our list (only Baseten, in the US); otherwise Claude answers. Claude's choices: the US only; exam papers, topics and photos always stay with Claude; anything that looks like a name, email or school goes to Claude. Evidence, costs and steps: `docs/OPEN-MODELS.md`.
- **24 Dec 2026: refunds and contact** (Nimesh asked for both and gave the email `thestudyclub@geval.com.au`; he said yes to Claude's draft of the rule, #122). Public page `/refunds`: cancel any time and keep the paid month; charges made by mistake are refunded in full; a problem we can't fix, or a major one, means a refund for what wasn't received; no refund of a started month for a change of mind. Refunds are made by hand in Stripe and change no tier. The page never replaces rights under Australian Consumer Law. The privacy page gives the support email and how to complain (added with the wording fixes after his review of the live policies the same day).
- **24 Dec 2026: terms of use** (Nimesh asked for them). Public page `/terms`, Claude's draft from how the app works; not legal advice, and no lawyer has read it. Claude's choices, all promises to families: 30 days' notice by email of a price rise or a change that matters; unused paid days refunded if we close an account or stop Premium; no limit on our liability; Victorian law. Linked from the footers, log-in, `/welcome` and beside the pay button. The app doesn't record that someone agreed to a version of the terms.
- **24 Dec 2026: anyone can pay** (Nimesh: "anyone can pay - assume people are over 16 - we don't do age checks"). Any student can pay for their own Premium, or a linked parent can. This replaces the 16 and over rule for paying only: joining is unchanged (the 16 or over tick box, and a parent agreeing first under 16).
- **24 Dec 2026: professional advice waits for 100 paying students** (Nimesh). A lawyer, an accountant and a privacy reviewer are engaged at 100 paying students, not before anyone pays. VCAA and Edrolo permission isn't part of this. What each will check: "Professional advice" in `docs/ROADMAP.md`.
- **19 Dec 2026: what can be sold without VCAA or Edrolo.** *(Counted before the new questions below, which fixed the numbers; the point about `key_points` still stands.)* Counting only questions from neither, every topic has enough for a quiz in GENM34 (20 of 20 topics). The others don't: CHEM34 6 of 20, METH34 6 of 17, PSYC34 3 of 20, BIOL34 0 of 20. Also, each topic's `key_points` are VCAA's words and students see them, so they need rewording before a subject is sold without VCAA's permission.
- **19 Dec 2026: new questions from the course** (Nimesh's yes to loading and approving). 1,266 questions based on neither VCAA nor Edrolo, following `docs/NEW-QUESTIONS.md`: CHEM34 324, BIOL34 343, PSYC34 333, METH34 226, GENM34 40. `source_ref` is like `Original T05, from the course 1`; `source_seq` runs from 40101 (CHEM34), 50101 (BIOL34), 60101 (PSYC34), 70101 (METH34) and 80201 (GENM34). Counting only questions from neither source, every topic now has at least 16 for quizzes, and at least 3 extended in the three sciences. A second Claude worked the multiple choice and number answers without seeing ours; no teacher has checked them.
- **19 Dec 2026: Edrolo-modelled questions: the too-close ones are retired, the rest stay** (Nimesh's choice, instead of retiring them all). Claude read all 1,194 beside the book and retired 510: CHEM34 340, BIOL34 95, PSYC34 75. Too close means nearly the same wording, only names or numbers changed, the same made-up situation, or the same set of options; doubtful ones were retired too. 684 stay live (CHEM34 345, BIOL34 190, PSYC34 149). 32 Biology ones had no matching question number, so they were compared with the nearest one. Students' results stay, and a retired question can be switched back on. This was Claude's judgement, not legal advice: the 684 are still each based on a book question, and **the app can't yet keep them from a paying account** (`mayShow` lets through every ref that starts `Original `). Roadmap job 14.
- **19 Dec 2026: keep every VCAA question** (Nimesh: he'll activate them later). Never retire or delete them to solve the permission problem; #90's setting keeps them away from an account instead.
- **19 Dec 2026: parents can download and ask to delete** (`src/lib/your-data/`, `/parent/download`). The download holds what a parent already sees in the app, not the student's own writing, and says what else is kept. Deleting is done by an admin on the People page, who types the name to confirm; it removes the notes photos, then the log-in, and the database removes the rest. Claude's choices: it's refused while a safety alert hasn't been followed up, because the alert would go too; mentors and admins can't be deleted there.
- **19 Dec 2026: students of 16 or over agree for themselves** (Nimesh: Year 12 students can make their own decisions). No parent needed: the admin picks who agrees when adding a student, and a student who agrees for themself is asked at their first log-in (`/welcome`); nothing opens before that. Under 16, a parent or guardian still agrees first. Claude's choices: the student ticks that they're 16 or over, we don't ask for a date of birth, and only Years 10 to 12 can do it. The Children's Online Privacy Code (December 2027) sets the age at 15. Rules: `src/lib/consent.ts`.
- **23 Dec 2026: the vision** (Nimesh). Earn an income by capturing the largest audience with most of the content free, charging a premium for AI and an ultra premium for a human tutor, then selling Study Club to other tutors. What it changes and jobs 22 to 24: "The vision" in `docs/ROADMAP.md`. Nothing is changed in the app until Nimesh says yes to each job. Claude Duet helps with the business side and doesn't touch the code or the database.
- **19 Dec 2026: students first, then families, then mentors** (Nimesh). The number that matters is **students who practised on 3 or more days this week**; first target 20 by the end of Term 1 (Claude's guess). Independent tutors bringing their own students (they'd pay for each one) is the idea to test later; schools later still.
- **19 Dec 2026: students invite friends with their own link** (Nimesh). `/student/invite` gives the link, the friend asks at `/join/<code>`, ~~and an admin says yes on the People page: still invite-only~~ (they join straight away since 24 December, below). Rules: `src/lib/invites/rules.ts`. Claude's choices: 16 or over only (Years 10 to 12); new accounts are Premium, with our own questions only; at most 10 waiting for each student and 50 a day; the page never says whose link it is; ~~no reward for inviting~~ (rewards: 24 December, below); the app emails nobody, so someone has to tell the friend they're in.
- **19 Dec 2026: tiers are in the app** (Nimesh's yes to building them). Each student's account has a tier, and every rule is in `src/lib/tiers.ts`. Free: one subject, no "Check with AI", no "Teach this topic", US$0.50 of AI a month (quiz marking still works). Premium and Mentor: everything, US$6 of AI a month. An admin sets the tier on the People page; nothing can be bought yet. Claude's choices: everyone in the club starts on Premium; what each tier includes and the limits; changing tier never deletes progress; a student with more than one subject can't move to Free until the admin takes the others away; **students see no adverts for other tiers** (they're children), so features they don't have are just not shown; help and safety flags never depend on the tier.
- **19 Dec 2026: every account is separate** (Nimesh: each account, not just each family). A student's data is seen only by that student, the parents and mentors linked to them, and admins. `student_links` is the only way in, and the admin can change links on the People page; taking one away ends access at once. Claude's choice: **only admins can open or change the question bank, topics, figures and source documents**, because they're shared by everyone (migration `20261219100000_separate_accounts`). Where this file says a mentor approves or edits content, read "admin". Mentors see approved topics, and the questions their own students flagged (through server code); they can answer "no change needed", but only an admin can mark one fixed. There are no clubs or family groups. The monthly AI budget is shared, with a limit for each student (tiers, above).
- **19 Dec 2026: AI checks written answers in the daily review** (Premium, part 1; Nimesh's request). `src/lib/review-check/`, prompt `src/lib/ai/prompts/check-review.ts`. "Check with AI" shows each marking point as covered, partly or missing, what was wrong, and why the answer is right. Claude's choices: only when the student presses the button; the Sonnet-class model, because it explains; at most 30 checks a day each (`DAILY_AI_CHECKS`); it suggests a rating but the student picks, so the AI never decides the schedule or "Secure"; the answer is never saved, so a safety flag from it (`source` = `review`) has no text to read. Part of Premium and Mentor. The AI can't see a question's figure. Multiple-choice and number answers are still marked by the app and show the saved explanation.
- **18 Dec 2026: study days, not streaks** (Claude's choice). The student's home page counts study days in the week against the plan's 5. A missed day never resets anything, and there are no notifications.
- **18 Dec 2026: the student home page is one card per subject** (Nimesh's choice). Each card has a circle that fills up with the share of topics complete (a tick at 100%), that subject's study days, its daily review, its next quiz, and its topics (closed until tapped). Ratings come last. Each subject has its own symbol and a light tint on its card heading (`src/components/subject-look.tsx`; add new subjects there); the rest stays black and white (Nimesh's choice). **The goal is 5 study days a week in each subject** (five subjects = 25), and extra days in one subject don't count for another (`weekTotal` in `src/lib/progress/week.ts`). The parent page uses the same goal and shows each subject's study days (but counts only *passed* quizzes, so it can show fewer days than the student sees).
- **18 Dec 2026: app feedback, BugHerd style** (Nimesh's choice: pins and a board, no pictures of the screen). Everyone has a Feedback button in the corner of every page (`src/components/feedback-button.tsx`): tap it, tap the thing you mean, write a note. It saves the name of what was tapped, never typed text, paragraphs or a chosen answer (`src/lib/feedback-spot.ts`). The admin works on a board (New, Planned, Doing, Done, Not for now) and can reply; the sender sees the column and reply on `/feedback`, and their home page points out changes from the last 7 days. No AI reads it and nobody is emailed. Only the sender and admins can read a note; at most 20 a day each; students see Kids Helpline's number, because nobody reads these straight away. `sendFeedback` must not call `revalidatePath` (it would re-render a quiz or review underneath).
- **18 Dec 2026: students can flag any question** (Nimesh's choice): a flag symbol in the corner of each question, in the quiz, its results and the daily review, with a reason and an optional note (`src/lib/flags/`). Mentors see flagged questions together, with the saved answer and what the student answered in the quiz, and mark them fixed or no change needed. The student sees the decision on their Feedback page. Claude's choices: a flag never changes a score or hides the question; "the answer looks wrong" is only offered once the answer is shown; only linked mentors and admins see flags; no AI reads them. Flags on a question are not safety flags (`safety_flags`) or app feedback (`app_feedback`).
- **18 Dec 2026: one dashboard for parents and mentors** (Nimesh: the same for both, for the time being). `src/components/student-dashboard.tsx`, with the counts worked out in `src/lib/progress/overview.ts` and loaded by `src/lib/progress/dashboards.ts` (RLS decides which students). Parents see it on `/parent`; mentors and admins see a list of students on `/mentor`, under any safety flags and above the tools, and open one with `?student=`. `/mentor/students` now goes there. Because it's shared, it must only hold what a parent may see: no failed tries, answers, notes or ratings. If mentors need more, put it on a mentor-only part of the page, not in the shared component.
- **18 Dec 2026: what parents see in the week summary** (Claude's choice, to stay within the privacy page): days with daily review or a *passed* quiz, review questions answered, quizzes passed, and topics under 60%. Tries that weren't passed are not shown.
- **18 Dec 2026: General Maths 3&4 is `GENM34`** (same VCE Mathematics study design as Methods, 2023–2027), 20 topics. Its headings say "Topic area" and not "Area of study", because VCAA puts recursion, matrices and networks together in one area of study. The first 142 questions are original, with number answers worked out by code; Nimesh approved them and 38 more Methods originals that day. `source_seq`: topic × 100 + number for General Maths; 20000 + that for the Methods ones; 30000 + question number for VCAA 2025 Exam 1 (`VCAA 2025 Exam 1 Q12`).
- **18 Dec 2026: quiz shows one question at a time** (Nimesh's choice), with Back, Next and numbered buttons. Claude's choices: students can skip and come back, everything is marked together at the end (one AI call), and nothing is sent until every question has an answer. After a reload it carries on at the first unanswered question.
- **18 Dec 2026: equations are typed as plain text with help** (`src/components/answer-box.tsx`, rules in `src/lib/science/typing.ts`). Written answers in chemistry and maths get symbol keys, `->` turns into →, and "How it looks" shows the small numbers and charges as they type. The saved answer is still plain text. Used in the quiz and the daily review.
- **18 Dec 2026: number answers** may be typed as fractions, mixed numbers, powers of ten or `k = 50`. The box uses the normal keyboard because the iPhone number pad has no minus sign.
- **24 Dec 2026: parts map (heat map)** (Nimesh: split the syllabus into finer parts, questions for each part, and a heat map for students and parents; Claude decides the number). Chemistry first: **114 parts**, 4 to 9 a topic, in our own words; every approved CHEM34 question tagged with its main part and at most one more. Students see the map from their subject card (`/student/parts`) and can practise a part; parents and mentors see it from the dashboard (`/progress/parts`). Claude's choices: each question counts once by its latest answer (as for topic scores); a part gets a colour after 3 answers; under 60% red, 85% and over green; practising a part uses the student's own cards for that part, early if they aren't due, and every answer counts in daily review; parts with no questions of the student's own kind still show, uncoloured. Rules: `src/lib/parts/rules.ts`. **Biology followed the same day** (124 parts, every question tagged, 268 new questions for thin parts; roadmap job D2). Its tag file uses `source_seq`, not question ids. **So did Psychology** (134 parts, every question tagged, 313 new questions for thin parts; roadmap job D3; tags by `source_seq` too). In explanations, name an answer by what it says, never by its position ("the second option"). **Methods and General Maths followed on 25 December** (97 and 103 parts, every question tagged, 272 and 273 new questions for thin parts; roadmap jobs D4 and D5; tags by `source_ref`, because `source_seq` isn't unique in Methods). Other subjects later.
- **24 Dec 2026: Specialist Maths (`SPEC34`) and Physics (`PHYS34`) are built, loaded and approved** (Nimesh: "build out the subjects", then his yes to load both; approved 25 December). SPEC34: 19 topics, 94 parts, 541 questions. PHYS34: 20 topics, 103 parts, 581 questions. Roadmap jobs D6 and D7. Everything is ours: topics, key points, parts and questions, so both can go to any account. Both study designs end on 31 December 2027. Claude's choices: a question about an algorithm is written as plain steps; Specialist's topics have no unit, because its areas of study run across Units 3 and 4. On the join form, the public pages and the plan page (`COVERED`, `WAITLIST_SUBJECTS`) since 25 December (Nimesh: "Add them"). One form takes at most 5 subjects (`MAX_SUBJECTS`), because the database checks that too.
- **24 Dec 2026: phones first** (Nimesh: students will mostly use a phone). Claude's choices: a tab bar at the bottom on phones (`src/components/tab-bar.tsx`; students get Home, Review and Feedback), and Feedback is the last tab, so it no longer floats over answers (it still floats in the corner on bigger screens). Pages with one job (quiz, results, a review question, "Teach this topic") pass `focus` to `SignedInShell`: on a phone they show only a way back, Feedback and the page, with the main buttons fixed at the bottom (`ActionBar` in `src/components/action-bar.tsx`). Everything you press is at least 44px tall on a touch screen (the base rules in `globals.css`), and text boxes are 16px so iPhones don't zoom in. Use `BackLink` for "← My topics" links.
- **24 Dec 2026: customer support is run by Claude** (Nimesh: he shouldn't have to touch it). Public help centre `/help` (answers in `src/lib/help/answers.ts`: change one in the same PR as the rule it describes), then email. Rules: `docs/SUPPORT.md`. Claude's choices: one queue only, email, so app feedback stays unread by AI as the privacy page says; replies say they're from an AI; three things still reach Nimesh (safety, refunds, deleting an account).
- **24 Dec 2026: contact email is `support@thestudyclub.au`** (Nimesh). `thestudyclub.au` is a secondary domain in his Google Workspace, with MX, SPF and DKIM records at GoDaddy (DMARC was already there, set to quarantine). `thestudyclub@geval.com.au` is an alias of the same mailbox. Another service that sends as this domain needs adding to its SPF or DKIM first. Log-in codes still come from `mail.piyatissa.com`.
- **24 Dec 2026: anyone of 16 or over can join automatically** (Nimesh: "anyone can join automatically"; #140). Form at `/join` or a friend's link, a code by email, then `/welcome` to agree. Nobody says yes first; `/mentor` shows how many joined this week. Under 16 is unchanged: a parent agrees, and an admin adds the student. Rules and the switch (`JOINING_OPEN`): `src/lib/invites/rules.ts`. Claude's choices: the account is made only after the code is typed, so nobody can join with someone else's email; without a friend's link you start on Free with one subject; at most 15 people an hour and 50 a day, so a robot can't use up the log-in emails; the form never says whether an email has an account; everyone without the admin's exam questions setting now gets only questions based on neither VCAA nor Edrolo ("own" in `src/lib/question-rights.ts`), because the book permission is for the club.
- **24 Dec 2026: rewards for inviting friends** (Nimesh's rules, final version the same evening; the switch is `INVITE_REWARDS` in `src/lib/invites/rewards.ts`). The friend gets 30 days of Premium from their first log-in, then Free, keeping their progress. **The inviter gets 7 days when the friend has studied on 5 different days in those 30, and another 30 days when someone starts paying for the friend's Premium** (A$20 off the next bill if someone pays for the inviter's plan). At most 20 rewards a calendar year. **Students of any age can invite and earn**; a friend under 16 still needs a parent to agree first. The second can't be earned until Premium is on sale. Claude's choices: both kinds count towards the 20; a paying inviter's 7 days are A$5 off the next bill; the friend can start paying at any time, not only in those 30 days; a refunded payment earns nothing; Premium from an invite has US$2 of AI a month, not US$6; the subject studied most is kept at the end; students with Premium from the club get nothing extra; it's all worked out overnight in `/api/clean-up`; the inviter sees a count, never who. If an admin saves a tier, that replaces any invite days. Design: the "Study Club referral program" doc.
- **Textbook questions (Edrolo VCE Chemistry Units 3&4, 3rd ed.):** Nimesh confirmed the club has permission to use the book, but since 17 Dec 2026 no book questions are shown to students, only originals modelled on them. The book itself stays out of the repo.

---

## 10. Current state (update this as things change)

**START HERE (18 Dec 2026).** The app is built and live; students start on 1 January 2027. This block is the latest; the dated notes below are history.
- **What to do next:** `docs/ROADMAP.md`, from the top. **What needs a yes:** "Who decides what" in section 7.
- **Waiting for Nimesh's yes:** the list at the top of the roadmap.
- **Approved questions (25 December):** CHEM34 1,295 · BIOL34 1,132 · PSYC34 1,055 · METH34 864 · GENM34 633 · PHYS34 581 · SPEC34 541 (6,101 in total). No drafts, and none waiting for a figure. 510 Edrolo-modelled ones are `retired`. Where they come from is in section 9, "new questions from the course"; 244 more Chemistry ones written the same way were added on 24 December for the thin parts of the parts map (`source_seq` 45101 to 47030), 268 more Biology ones (55119 to 57044) and 313 more Psychology ones (65118 to 67061). On 25 December, 272 more Methods ones (72117 to 73740) and 273 more General Maths ones (83106 to 85024) followed, then the two new subjects: Physics (100101 to 102033) and Specialist Maths (110101 to 111929).
- **Nightly runs:** two scheduled tasks in Nimesh's Claude account, "Study Club nightly build" (10:38 pm Melbourne) and "Study Club morning report" (6:22 am). They run in the cloud and can't reach the Mac. Each build updates "Last night" in the roadmap, and the report is written from it. A third, "Study Club support" (7:40 am and 4:40 pm), answers support email: `docs/SUPPORT.md`.
- **Tested 18 Dec 2026 on the live site as Test Student, at phone width:** a full daily review session (Chemistry), a quiz (Methods, Normal distribution) and the home page. They work; the faults found are fixed in #57 to #59. The year plan's messages were checked by running its code at ten dates in 2027, because it only starts on 1 January.
- **Not checked yet:** Claude has worked the Chemistry, Biology and Psychology originals twice (finished 18 December), but no person has checked any original question's answer; a teacher could start with `docs/TEACHER-CHECK.md` (`ai_suggested`, approved: 973 CHEM34, 838 BIOL34, 842 PSYC34, 593 GENM34, 544 METH34). The 1,266 new questions of 19 December and the 244, 268 and 313 of 24 December, and the 272 and 273 of 25 December, and all of Physics and Specialist Maths, haven't been tried in a real quiz. Nothing has been tested on a real iPhone or iPad. The new parent page has only been seen with made-up data.
- **Thin topics:** none now. 157 more originals were loaded and approved by Nimesh on 19 December (`source_ref` like `Original T05, General Maths top-up draft 3`), so every topic has at least 16 quiz questions. A quiz draws 8, so a second try can be all new, but a third can't.

**Live:** https://thestudyclub.au (bought at GoDaddy by Geval Pty Ltd, DNS kept there; `www` redirects to it; the old https://study-club-dun.vercel.app still works) · Vercel team `mithuru`, Pro plan, functions in `syd1`.
Preview links look like `https://study-club-git-<branch>-mithuru.vercel.app` (Vercel login required to view).
**Supabase:** project `study-club` (ref `gufkqduptkzclhsoazbu`), Sydney, org "Mithuru", free plan. Public sign-ups OFF; "automatically expose new tables" OFF; Site URL = `https://thestudyclub.au` (24 December 2026); redirect allow-list = `/auth/callback` at the new address, the old `study-club-dun.vercel.app` and `http://localhost:3000`.
**Email:** Resend, domain `mail.piyatissa.com` (verified, Tokyo region, tracking off). The root domain piyatissa.com uses Google Workspace: never touch its DNS records.
**Admin:** Nimesh (`nimesh@piyatissa.com`), role `admin`.

**Done (merged):** M0, M1, M2 (AI wrapper, curriculum/objectives tables, PDF upload + extraction, objective proposal + review). Migrations applied: `20261112100000_profiles_and_links`, `20261112230000_ai_usage`, `20261113090000_curriculum_and_objectives`, `20261113100000_sources_bucket`.
**Built 27 Nov 2026, waiting to merge (stacked PRs, merge in order):** #16 M2b any subject + topics → #17 M3 question bank → #18 M4 notes → #19 M4 checkpoint + safety flags → #20 M5 dashboards. Each of #16–#19 has a migration to apply to the live database **before** merging (`20261127090000_any_subject_topics`, `20261127100000_questions`, `20261127110000_notes_and_progress`, `20261127120000_checkpoint_and_safety`).
**15 Dec 2026:** all migrations applied and #16–#20 merged. CHEM34: 20 topics approved; 336 questions approved (VCAA 2024, 2025, 2025 NHT exams + Edrolo ch 4 and 11). Test accounts (15 Dec 2026): 'Test Student' (nimesh+test@piyatissa.com), 'Test Parent' (nimesh+parent@piyatissa.com) and 'Test Mentor' (nimesh+mentor@piyatissa.com), both linked to Test Student. Log-in codes arrive in Nimesh's Gmail. Notes step switched off (PR feat/skip-notes-step).
**Older plan (kept for reference) – Next:** apply migrations + merge; upload the VCE Chemistry 3&4 study design, propose/approve topics; upload 2024/2025 exams + examiner reports, extract/approve questions; test notes and checkpoint with a test student. Then M4 step 3: daily FSRS review, figures for questions, privacy page.
**15 Dec 2026: daily review (#24) and figures (#25) merged and live**; migrations `20261215130000_review_deck` and `20261215140000_figures_bucket` applied. The questions that were waiting for a figure have since been done. Next for V1: Supabase backups/plan decision, three-account test pass.
Maths Methods 3&4 (`METH34`): subject added 15 Dec 2026 (migration `20261215110000_add_methods34`); 320 questions approved 15 Dec 2026 (VCAA 2024, 2025 and NHT Exams 1 and 2; refs like `VCAA 2024 Exam 2 Section A Q12`). Exam PDFs are on the Mac in `Claude outputs/methods/exams/` (that folder is git-ignored; never commit it).
Biology 3&4 (`BIOL34`): subject added by migration `20261218100000_add_biology34`. Source files are on the Mac in `Claude outputs/biology/` (git-ignored; never commit them). Topics loaded and approved 17 Dec 2026. **615 questions approved 17 Dec 2026, no drafts:** 294 from past exams (VCAA 2024, 2025 and both NHT; refs like `VCAA 2025 Section B Q2a`, `VCAA 2024 NHT Section A Q12`) and 321 original questions modelled on Edrolo (refs like `Original T09, modelled on Edrolo 5C Q13` or `Original T09, assessor report gap 1`). Every topic has at least 17, with multiple choice, short and extended questions.
- Checks: all 314 multiple-choice and numeric answers re-worked without the saved answers (all matched); written answers read against the marking rules in section 9; original questions compared with the textbook text (only stock phrases matched). Nobody other than Claude has checked the originals, so their answers stay marked `ai_suggested`: a mentor should spot-check some.
- Figures added 17 Dec 2026 to the 5 past exam questions that needed one; none are waiting.
**17 Dec 2026, CHEM34 question bank:** 929 approved, no drafts. 593 are original questions modelled on Edrolo; their answers are still marked `ai_suggested` (not checked by a person one by one).
**17 Dec 2026:** 60 more original CHEM34 questions added as drafts, on skills the assessor reports show are weak (`source_ref` like `Original T09, assessor report gap 1`).
**17 Dec 2026, CHEM34 book questions replaced:** the 92 Edrolo questions were retired, then deleted at Nimesh's request (no student had answered one). Their 92 original replacements (`source_seq` 14001 to 14092) were approved by Nimesh the same day. Claude checked their answers; no person has yet (`ai_suggested`).
**17 Dec 2026, PSYC34 question bank:** 20 topics approved. **474 questions approved** by Nimesh. 2023 Section A Q36 and Q37, which describe rocks being thrown at a child, were deleted at his request: don't load them again. 213 are from the VCAA 2023, 2024 and 2025 exams (`state_pct` filled in; 2024 Section A Q39 left out because VCAA accepted every option) and 261 are original (`ai_suggested`), modelled on Edrolo or written for weak spots in the assessor reports. Every topic has at least 15, with multiple choice, short and extended answers. Claude checked the original answers; no person has yet. Tables and diagrams are described in words; `VCAA 2024 Section A Q27` has its graph as a figure. The textbook's "8 ways" framework isn't in the study design, so it isn't used. Source files are in `Claude outputs/psychology/`.
**Source files on the Mac** (exams, reports, textbooks, study designs) are in `Claude outputs/` (`chemistry/`, `methods/`, `year 8 maths/`, `science/`), moved out of Downloads 17 Dec 2026. The folder is git-ignored; never commit it.
**Privacy page:** public `/privacy` (CLAUDE.md 6.3), linked from the login page and every signed-in page's footer. Requests to see, fix or delete information, and complaints, go to the support email, a mentor or the club admin, answered within 30 days. Update it whenever what we collect changes.
Year 8 Maths (left out since 18 Dec 2026): textbook uploaded and extracted (Essential Mathematics for the Victorian Curriculum 8, 3rd ed., 955 pages → 213 chunks); no curriculum or topics yet.

**Checks Claude runs (18 Dec 2026):** in the cloud workspace, a clone with `npm ci` can run lint, tests and `next build` (Google Fonts is blocked there, so the build check swaps in a system font). Screens are checked by rendering components with made-up data. A local test database was blocked by the session's permission check, so migrations were not test-run that night.
**Earlier:** migrations on a local Postgres 16 with stub `auth`/`storage` schemas plus per-role RLS scripts; `tsc --noEmit` and `eslint src` in the Mac VM (`~/Documents/study-club`, mounted), using a git-ignored `.claudecheck/` tsconfig with generated route types because `next typegen`/`next build` can't run there (no network for the SWC binary).

**How work gets done right now**
- Nimesh is new to GitHub. Explain steps plainly; one step at a time.
- **Nimesh stays out of the terminal (15 Dec 2026): Claude runs everything** — git, migrations, installs, checks — and only asks Nimesh for decisions and approvals ("merge").
- Packages on the Mac: the Mac VM (`device_bash`) can reach the npm registry, but don't run a full `npm install` there (it's Linux and could swap the Mac's platform-specific packages). For a new pure-JS package, `npm pack <name>@<lockfile version>` and unpack it into `node_modules/<name>`. A package with native binaries needs `npm install` run on macOS itself.
- Claude makes branches and commits as `Nimesh Piyatissa <230788794+nimesh-afk@users.noreply.github.com>`, pushes and opens/merges PRs through the Claude GitHub App (connected 27 Nov 2026). What can be merged without asking is in "Who decides what" (section 7); everything else waits for Nimesh's yes. After a merge, Claude brings Nimesh's Mac copy (`~/Documents/study-club`) up to date on `main`.
- Older setup: a fine-grained GitHub token in `.git/claude-token` on the Mac (expires Feb 2027). **Never print or log the token.**
- Testing is on the live site and Vercel preview links (Nimesh doesn't run `npm run dev`).
- Chami (second builder) hasn't joined yet. When she does: add as GitHub collaborator, set ruleset "protect-main" Required approvals to 1, add her on the People page.
