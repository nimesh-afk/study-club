// The ONLY place that calls the AI (CLAUDE.md 2, 6.3): Claude, unless a switch in open-models.ts
// sends one use to an open model (all off; docs/OPEN-MODELS.md). Every call:
//   1. checks the budget first (monthly cap, per-student daily cap),
//   2. puts the child-safety prompt before the task's own instructions,
//   3. records tokens and cost in ai_usage afterwards.
// Server code only: the API key must never reach the browser.
// Never log prompts or responses (CLAUDE.md 6.1). Never put student names or
// emails in a prompt: use internal ids only.
import Anthropic from "@anthropic-ai/sdk";
import type { Role } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkBudget, recordUsage } from "./budget";
import { MODELS, costCents, type ModelTier } from "./models";
import { openModelFirst, type AiUse } from "./open-models";
import { SAFETY_SYSTEM_PROMPT } from "./prompts/safety";

let anthropic: Anthropic | null = null;
function getAnthropic(): Anthropic {
  if (typeof window !== "undefined") {
    throw new Error("Claude must never be called from the browser.");
  }
  anthropic ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return anthropic;
}

export type AskOptions = {
  // Short label stored in ai_usage, e.g. "propose_objectives".
  purpose: string;
  // "main" (Sonnet-class) or "cheap" (Haiku-class). See models.ts.
  tier: ModelTier;
  // Which switch in open-models.ts applies. Left out = always Claude. Never set it for anything
  // that sends photos, uploaded papers or book pages.
  use?: AiUse;
  // Who the call is for (from requireRole). Null for background jobs.
  user: { id: string; role: Role } | null;
  // The task's own instructions. Added after the safety prompt.
  instructions: string;
  // The message to answer: keep it to the smallest useful context (CLAUDE.md 5.3).
  prompt: string;
  // Optional images (e.g. photos of notes), sent before the prompt text.
  images?: { mediaType: "image/jpeg" | "image/png" | "image/webp"; base64: string }[];
  maxTokens?: number;
};

// Thrown when Claude didn't give a usable answer (refused, cut off, bad JSON).
// `declined` is true only when Claude refused.
export class AiAnswerError extends Error {
  constructor(
    message: string,
    public declined = false,
  ) {
    super(message);
    this.name = "AiAnswerError";
  }
}

// Budget first, then the open model if its switch is on, otherwise (or if anything about it
// isn't right) Claude.
async function callAi(options: AskOptions, jsonSchema?: Record<string, unknown>): Promise<string> {
  await checkBudget(options.user);
  return openModelFirst(
    {
      use: options.use,
      hasImages: Boolean(options.images?.length),
      system: [SAFETY_SYSTEM_PROMPT, options.instructions],
      prompt: options.prompt,
      schema: jsonSchema,
      maxTokens: options.maxTokens ?? 2000,
    },
    {
      apiKey: process.env.AI_GATEWAY_API_KEY,
      fetch,
      // The person's name, only to make sure it isn't in what we're about to send.
      personName: async () => {
        if (!options.user) return null;
        const { data } = await createAdminClient()
          .from("profiles")
          .select("display_name")
          .eq("id", options.user.id)
          .maybeSingle();
        if (!data) throw new Error("Could not check the name.");
        return data.display_name;
      },
      // An answer we didn't use gets its own label, so its cost counts but it isn't taken off a
      // student's daily number of checks (those count ai_usage rows by purpose).
      record: ({ used, ...usage }) =>
        recordUsage({
          userId: options.user?.id ?? null,
          purpose: used ? options.purpose : `${options.purpose}_unused`,
          ...usage,
        }),
    },
    () => callClaude(options, jsonSchema),
  );
}

async function callClaude(
  options: AskOptions,
  jsonSchema?: Record<string, unknown>,
): Promise<string> {
  const model = MODELS[options.tier];
  const response = await getAnthropic().messages.create({
    model,
    max_tokens: options.maxTokens ?? 2000,
    system: [
      { type: "text", text: SAFETY_SYSTEM_PROMPT },
      { type: "text", text: options.instructions },
    ],
    messages: [
      {
        role: "user",
        content: options.images?.length
          ? [
              ...options.images.map((image) => ({
                type: "image" as const,
                source: { type: "base64" as const, media_type: image.mediaType, data: image.base64 },
              })),
              { type: "text" as const, text: options.prompt },
            ]
          : options.prompt,
      },
    ],
    ...(jsonSchema
      ? { output_config: { format: { type: "json_schema", schema: jsonSchema } } }
      : {}),
  });

  // Count cache tokens as normal input: we don't use caching yet, and this
  // can only over-estimate the cost, never under-estimate it.
  const usage = response.usage;
  const inputTokens =
    usage.input_tokens +
    (usage.cache_creation_input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0);
  await recordUsage({
    userId: options.user?.id ?? null,
    purpose: options.purpose,
    model,
    inputTokens,
    outputTokens: usage.output_tokens,
    costCents: costCents(model, inputTokens, usage.output_tokens),
  });

  if (response.stop_reason === "refusal") {
    throw new AiAnswerError("Claude declined to answer.", true);
  }
  if (response.stop_reason === "max_tokens") {
    throw new AiAnswerError("Claude's answer was cut off (raise maxTokens).");
  }
  return response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("");
}

// Plain-text answer (explanations, feedback).
export async function askClaude(options: AskOptions): Promise<string> {
  return callAi(options);
}

// Structured answer (grading, proposing objectives). Claude must reply with
// JSON matching `schema` (a JSON Schema object); we parse it for you.
export async function askClaudeJson<T>(
  options: AskOptions,
  schema: Record<string, unknown>,
): Promise<T> {
  const text = await callAi(options, schema);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AiAnswerError("Claude's answer was not valid JSON.");
  }
}
