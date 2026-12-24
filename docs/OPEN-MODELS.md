# Open models through Vercel's AI Gateway

**Built, switched off.** Every AI call still goes to Claude, exactly as before. This page says what was built, which companies could run the open models, how to compare them with Claude, and what needs Nimesh's yes.

## The short version

- **There isn't much to save yet.** The app's AI cost 33 US cents in December. An open model can only save a share of that.
- **For quiz marking, both open models cost more than Claude does now.** Marking uses Haiku, the cheap Claude model.
- **Kimi costs more than Claude for everything.** Only DeepSeek for written feedback would be cheaper (about a tenth of the price for each word).
- So the comparison is worth running before a much larger free audience, and there is no hurry.

| US$ for a million tokens | In | Out |
|---|---|---|
| Claude Haiku 5.5 (marks quizzes now) | 0.10 | 0.50 |
| Claude Sonnet 5.5 (writes feedback now) | 2.00 | 10.00 |
| DeepSeek V4.1 Flash 1214 | 0.25 | 1.00 |
| Kimi K3 | 3.00 | 15.00 |

Open models also "think" before they answer, and that is charged as output, so the real gap for DeepSeek is smaller. The comparison measures it.

## The switches

All in `src/lib/ai/open-models.ts`:

| Use | What it covers | Now |
|---|---|---|
| `drafting` | Writing practice questions. **Nothing in the app does this yet** (questions are written outside the app and loaded), so this switch has nothing to act on | Claude |
| `marking` | Short written answers in the quiz | Claude |
| `feedback` | "Check with AI", "Teach this topic", English writing feedback | Claude |

`FAMILIES_TOLD` is a second lock. While it is `false`, marking and feedback stay on Claude **whatever their switch says**, because they send students' work.

These always use Claude: notes photos, splitting uploaded exam papers into questions, and proposing topics. The last two would send VCAA or textbook material to another company.

## The limits, enforced in code

Every request to an open model:
1. requires zero data retention and no training on prompts;
2. names the only hosts that may run it, and never offers another model;
3. requires the model to run in the US, and goes in through Vercel's US address;
4. starts with the same child-safety prompt as Claude gets.

A request missing any of these is never sent. When the answer comes back, the app checks Vercel's record of which company ran it, where, and that zero retention was on. If that isn't confirmed, the answer is thrown away.

**Claude answers instead** if there is no key, no listed host is available, it takes over 20 seconds, there is an error, the answer is cut off or in the wrong shape, the model declines, or the limits aren't confirmed. The student sees no difference, apart from a longer wait.

**Personal details.** Prompts are built without names, emails, schools or account ids, for every model including Claude. A student can still type anything into an answer, so text going to an open model is checked first: if it has the student's own name, an email address, an account id or something that looks like a school's name, Claude is used. No check like this is perfect (a school's initials, or a friend's name, would get through). What goes to Claude is unchanged by this job. One English piece names a made-up college, so feedback on it always uses Claude.

**What is recorded.** `ai_usage` gets the model, the host and the cost. An answer that was paid for but not used is recorded with `_unused` after its purpose, so it counts towards the spending limits but not towards a student's daily number of checks.

## The hosts

One company passed for both models: **Baseten**. If it isn't available, Claude is used.

| | Baseten, for DeepSeek V4.1 Flash 1214 and Kimi K3 |
|---|---|
| Based in | United States (Vercel's catalogue) |
| Runs the model in | United States (Vercel's catalogue lists the US region for both models, and every request requires it) |
| Keeps prompts or answers | No. Baseten says its Model APIs don't store, retain or persist inputs or outputs. It has published an independent audit of this, and Vercel's catalogue marks it as strictly audited |
| Trains on them | No: Vercel's catalogue, and Baseten's terms |

Sources, read 24 December 2026:
- Vercel's AI Gateway catalogue entries for `deepseek/deepseek-v4.1-flash-1214` and `moonshotai/kimi-k3`.
- Baseten: [security practices](https://www.baseten.co/security-practices/), [terms](https://www.baseten.co/terms-and-conditions), [the audit](https://www.baseten.co/blog/audited-zero-data-retention-for-inference/).
- Vercel: [zero data retention](https://vercel.com/docs/ai-gateway/security-and-compliance/zdr), [no training](https://vercel.com/docs/ai-gateway/security-and-compliance/disallow-prompt-training), [where the model runs](https://vercel.com/docs/ai-gateway/security-and-compliance/regional-inference), [the US address](https://vercel.com/docs/ai-gateway/security-and-compliance/regional-hosting), [choosing hosts](https://vercel.com/docs/ai-gateway/models-and-providers/provider-filtering-and-ordering).

**How sure this is.** Vercel's and Baseten's pages were read through a documentation search and search results, because this workspace can't open them directly. **A person should open Baseten's terms and the audit before any switch is turned on.** Also:
- Baseten's own pages, as far as could be read, don't say where Model APIs run. That comes from Vercel.
- Baseten still keeps details about each request, such as its size and time, but not the text.
- Vercel's US address is marked beta.

**Not on the list**
- *Based in China, never allowed:* Alibaba, DeepSeek, Moonshot AI and Novita. The code refuses them even if someone adds them.
- *Keep data or may train on it:* Boundless, DeepInfra, inference.net, Pareto, Sail Research and Subconscious.
- *Amazon Bedrock (Kimi K3):* looks good and could be a second host, but Amazon's own data terms couldn't be opened to confirm it.
- *Modal:* strictly audited like Baseten, but the catalogue doesn't say where it runs.
- *Others* (Fireworks, Together AI, DigitalOcean, Wafer and more): Vercel marks them as keeping nothing, but either their location or an independent check of that is missing.

## The comparison: ready, not run

It needs two keys and a little money, so it waits for a yes. It sends only made-up answers (`scripts/compare-models/answers.ts`), using the app's real prompts and the limits above.

- **Marking:** 24 answers, each marked three times. It counts wrong answers marked right, right answers marked wrong, and safety concerns missed.
- **Feedback:** 10 answers. Rules check the marking points, mistakes, length and safety flag. A second file shows the feedback with the model names hidden, for a person to score.
- **Cost and speed** for each call.

What it needs:
1. An AI Gateway key and some credit in Vercel, and the Anthropic key, in `.env.local`.
2. A yes to spending **at most US$1.75** (probably well under US$1). It stops before US$3 whatever happens. Kimi is most of the cost.

Then Claude runs `node --env-file=.env.local scripts/compare-models/run.ts --run`. Without `--run`, it only shows the most it could cost. Results go in `comparison-results/`, which is kept off GitHub.

The set is small. It can show that a model is clearly worse; it can't prove that one is safe. **Missing a safety concern even once is a reason not to switch.**

## Request: privacy wording (needs Nimesh's yes; not live)

Only needed if marking or feedback is to move to an open model. In "How AI is used" on the privacy page, the paragraph that starts "The AI is Claude, made by Anthropic" would become:

> Most of our AI is Claude, made by Anthropic. When something needs checking, we send Anthropic the question, the answer, explanation or notes photo, and the marking guide, but never your name or email. Anthropic may process this outside Australia. Under Anthropic's commercial terms, it isn't used to train their models.
>
> Some written answers and explanations are checked by an open model instead: [Kimi or DeepSeek]. We send it through Vercel to Baseten. Both are companies in the United States, and that is where the model runs. We send the question, the answer or explanation, and the marking guide, but never your name, email, school or account. We only use companies that agree not to keep what we send or train on it. The companies that made these models, which are in China, don't receive it. Notes photos are never sent to an open model.

Suggested message to families, at least two weeks before the switch:

> We're planning to use a second AI to check some written answers in Study Club, starting on [date]. It runs in the United States, and the company running it doesn't keep your child's answers or train on them. We never send names, emails, schools or account details. Our privacy page explains more. If you have questions, or would rather we didn't use it for your child, tell us before then.

**The app has no way yet to keep one student on Claude.** Either build that first or leave out the last sentence. Study Club plans to opt in to the Privacy Act, which has rules about sending personal information overseas, so the privacy and safety review (roadmap job 15) should look at this before it goes live.

## Turning one on, in order

Each step needs Nimesh's yes.
1. The database change `20261224160000_ai_usage_host.sql` (adds the `host` column). Undo: `alter table public.ai_usage drop column host;` which loses only the host of each call.
2. The key and credit for the comparison. Run it, and read the results.
3. For marking or feedback: the privacy wording goes live and families are told. Then `FAMILIES_TOLD` becomes `true`.
4. `AI_GATEWAY_API_KEY` in Vercel's settings (server only), with a monthly spending limit on it.
5. Change that one use in `AI_CHOICE`. To go back, change it to `"claude"` or delete the key.

New hosts or models need their evidence on this page first.
