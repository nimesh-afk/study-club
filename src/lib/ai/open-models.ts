// Open models (Kimi, DeepSeek) through Vercel's AI Gateway: built, switched off for every use.
// Why, the evidence for each host, and how to switch one on: docs/OPEN-MODELS.md.
//
// The rules, all enforced here:
//   * every request asks for zero data retention, no training on prompts, and only hosts on our list;
//   * a request missing any of those is never sent;
//   * a reply that doesn't prove it kept to them is thrown away;
//   * whatever goes wrong, the answer comes from Claude instead.
// client.ts is the only caller in the app. Server code only. Never log prompts or replies.
import { OPEN_MODELS, costCents, type OpenModel } from "./models.ts";

// ---- The switches ----------------------------------------------------------------------------

// drafting = writing practice questions (no part of the app does this yet; no student work in it)
// marking  = short written answers in the quiz
// feedback = "Check with AI", "Teach this topic" and English writing feedback
export type AiUse = "drafting" | "marking" | "feedback";
export type AiChoice = "claude" | OpenModel;

// Changing one needs Nimesh's yes, after he has seen the comparison in docs/OPEN-MODELS.md.
export const AI_CHOICE: Record<AiUse, AiChoice> = {
  drafting: "claude",
  marking: "claude",
  feedback: "claude",
};

// A second lock on everything that sends a student's work. Only true once the new privacy wording
// is live AND families have been told. Until then those uses stay on Claude whatever is set above.
export const FAMILIES_TOLD: boolean = false;
const SENDS_STUDENT_WORK: Record<AiUse, boolean> = { drafting: false, marking: true, feedback: true };

export type Switches = { choice: Record<AiUse, AiChoice>; familiesTold: boolean };
const SWITCHES: Switches = { choice: AI_CHOICE, familiesTold: FAMILIES_TOLD };

export function chosenModel(use: AiUse | undefined, switches: Switches = SWITCHES): OpenModel | null {
  if (!use) return null;
  const choice = switches.choice[use];
  if (choice === "claude") return null;
  if (SENDS_STUDENT_WORK[use] && !switches.familiesTold) return null;
  return choice;
}

// ---- The hosts -------------------------------------------------------------------------------

// The only companies that may run each model. None is in China; each was shown to run in the US,
// keep nothing and not train on prompts (sources in docs/OPEN-MODELS.md). An empty list means
// Claude is used. Adding one needs its evidence written down there first.
export const HOSTS: Record<OpenModel, readonly string[]> = {
  kimi: ["baseten"],
  deepseek: ["baseten"],
};
// Never allowed, even if someone adds them above: companies based in China on Vercel's list.
const NEVER = ["alibaba", "deepseek", "moonshotai", "novita"];
const REGION = "us";

// Vercel's US entry point, so the request itself is also received in the US.
export const GATEWAY_URL = "https://us.ai-gateway.vercel.sh/v1/chat/completions";
const TIMEOUT_MS = 20_000;
// Both models think before answering, and those tokens count towards the limit.
const THINKING_TOKENS = 2000;

// ---- The request -----------------------------------------------------------------------------

export type OpenRequest = {
  model: string;
  messages: { role: "system" | "user"; content: string }[];
  max_tokens: number;
  stream: false;
  reasoning: { effort: "low"; exclude: true };
  response_format?: { type: "json_schema"; json_schema: { name: string; strict: true; schema: Record<string, unknown> } };
  providerOptions: {
    gateway: {
      zeroDataRetention: true;
      disallowPromptTraining: true;
      only: string[];
      inferenceRegion: { scope: "zone"; geoRegion: string };
    };
  };
};

export type OpenInput = {
  system: string[];
  prompt: string;
  schema?: Record<string, unknown>;
  maxTokens: number;
};

export function buildOpenRequest(model: OpenModel, input: OpenInput, hosts: readonly string[] = HOSTS[model]): OpenRequest {
  return {
    model: OPEN_MODELS[model],
    messages: [
      { role: "system", content: input.system.join("\n\n") }, // the safety prompt comes first
      { role: "user", content: input.prompt },
    ],
    max_tokens: input.maxTokens + THINKING_TOKENS,
    stream: false,
    reasoning: { effort: "low", exclude: true },
    ...(input.schema
      ? { response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: input.schema } } }
      : {}),
    providerOptions: {
      gateway: {
        zeroDataRetention: true,
        disallowPromptTraining: true,
        only: [...hosts],
        inferenceRegion: { scope: "zone", geoRegion: REGION },
      },
    },
  };
}

// Why a request may not be sent, or null if it may. Takes `unknown` on purpose: it checks what is
// really about to be sent, not what the types promise.
export function refusal(request: unknown): string | null {
  const r = request as { model?: unknown; models?: unknown; providerOptions?: { gateway?: Record<string, unknown> } } | null;
  const name = (Object.keys(OPEN_MODELS) as OpenModel[]).find((m) => OPEN_MODELS[m] === r?.model);
  if (!r || !name) return "unknown model";
  const gateway = r.providerOptions?.gateway;
  if (!gateway) return "no limits";
  if (gateway.zeroDataRetention !== true) return "zero data retention not required";
  if (gateway.disallowPromptTraining !== true) return "no-training not required";
  const region = gateway.inferenceRegion as { scope?: unknown; geoRegion?: unknown } | undefined;
  if (region?.scope !== "zone" || region.geoRegion !== REGION) return "region not required";
  const only = gateway.only;
  if (!Array.isArray(only) || only.length === 0) return "no hosts listed";
  if (only.some((h) => !HOSTS[name].includes(h) || NEVER.includes(h))) return "host not on the list";
  // Anything that could send the request to another model or bring our own keys for another host.
  if (r.models !== undefined || gateway.models !== undefined || gateway.byok !== undefined) return "other models allowed";
  return null;
}

// ---- What may be in it -----------------------------------------------------------------------

// Our prompts never contain names, emails, schools or ids, but a student can type anything. If the
// text looks like it has one, it isn't sent to an open model.
const EMAIL = /[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}/i;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const SCHOOL =
  /\b(?:[A-Z][\w'’.-]*\s+){1,5}(?:(?:Secondary|High|Grammar|Senior|Girls['’]?|Boys['’]?|Catholic|Anglican|Christian|Technical)\s+)*(?:College|School|Grammar|Academy)\b|\b(?:at|to|from|attend)\s+[A-Z][\w'’-]*\s+(?:High|Secondary)\b/;

export function hasPersonalDetails(text: string, personName: string | null): boolean {
  if (EMAIL.test(text) || UUID.test(text) || SCHOOL.test(text)) return true;
  // Each part of the name on its own, as a whole word, in any capitals.
  const words = new Set((text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []));
  const parts = personName?.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  return parts.some((p) => p.length > 1 && words.has(p));
}

// ---- The reply -------------------------------------------------------------------------------

type Reply = {
  choices?: {
    finish_reason?: string;
    message?: {
      content?: unknown;
      refusal?: unknown;
      provider_metadata?: {
        gateway?: {
          cost?: string | number;
          enabledZeroDataRetention?: boolean;
          routing?: {
            finalProvider?: string;
            modelAttempts?: { providerAttempts?: { provider?: string; inferenceEndpoint?: { geoRegion?: string } }[] }[];
          };
        };
      };
    };
  }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

// The company that answered, if the reply proves it kept to the limits; otherwise null.
export function provenHost(reply: Reply, model: OpenModel): string | null {
  const gateway = reply?.choices?.[0]?.message?.provider_metadata?.gateway;
  const host = gateway?.routing?.finalProvider;
  if (!gateway || !host || !HOSTS[model].includes(host) || NEVER.includes(host)) return null;
  if (gateway.enabledZeroDataRetention !== true) return null;
  const attempts = (gateway.routing?.modelAttempts ?? []).flatMap((m) => m.providerAttempts ?? []);
  // Every host that was tried saw the prompt, not only the one that answered.
  if (attempts.length === 0 || !attempts.some((a) => a.provider === host)) return null;
  if (attempts.some((a) => !a.provider || !HOSTS[model].includes(a.provider) || a.inferenceEndpoint?.geoRegion !== REGION))
    return null;
  return host;
}

// Does the answer have the shape we asked for? Covers what our own schemas use.
export function matchesSchema(value: unknown, schema: Record<string, unknown>): boolean {
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) return false;
  switch (schema.type) {
    case "object": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
      const fields = value as Record<string, unknown>;
      const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
      if (((schema.required ?? []) as string[]).some((k) => !Object.hasOwn(fields, k))) return false;
      return Object.entries(fields).every(([k, v]) =>
        Object.hasOwn(properties, k) ? matchesSchema(v, properties[k]) : schema.additionalProperties !== false,
      );
    }
    case "array":
      return Array.isArray(value) && value.every((v) => matchesSchema(v, (schema.items ?? {}) as Record<string, unknown>));
    case "integer":
      return Number.isInteger(value);
    case "string":
    case "boolean":
    case "number":
      return typeof value === schema.type;
    default:
      return true;
  }
}

// ---- Putting it together ---------------------------------------------------------------------

export type OpenUsage = { model: string; host: string; inputTokens: number; outputTokens: number; costCents: number; used: boolean };
export type OpenDeps = {
  apiKey: string | undefined;
  fetch: typeof fetch;
  personName: () => Promise<string | null>;
  record: (usage: OpenUsage) => Promise<void>;
};

// One request to an open model. Null means "use Claude". Every request that may have cost money is
// recorded, whether or not its answer is used.
export async function askOpenModel(model: OpenModel, input: OpenInput, deps: OpenDeps): Promise<string | null> {
  if (!deps.apiKey) return null;
  const request = buildOpenRequest(model, input);
  if (refusal(request)) return null;

  const record = (used: boolean, host: string, inputTokens: number, outputTokens: number, reported?: unknown) => {
    const cents = Number(reported) * 100;
    const known = reported !== undefined && Number.isFinite(cents) && cents >= 0;
    return deps.record({
      model: request.model,
      host: host.slice(0, 40) || "unknown",
      inputTokens,
      outputTokens,
      costCents: known ? cents : costCents(request.model, inputTokens, outputTokens),
      used,
    });
  };
  // When we never hear what it cost, count about the most it could have been.
  const mostInput = Math.ceil((input.system.join("").length + input.prompt.length) / 3);

  let reply: Reply;
  try {
    const response = await deps.fetch(GATEWAY_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${deps.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(request),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // The Gateway turned it down, e.g. no listed host is available: nothing was run.
    if (response.status >= 400 && response.status < 500) return null;
    if (!response.ok) throw new Error("server error");
    reply = (await response.json()) as Reply;
  } catch {
    await record(false, "unknown", mostInput, request.max_tokens);
    return null;
  }

  const gateway = reply?.choices?.[0]?.message?.provider_metadata?.gateway;
  const text = provenHost(reply, model) ? usableText(reply, input.schema) : null;
  await record(
    text !== null,
    gateway?.routing?.finalProvider ?? "unknown",
    reply?.usage?.prompt_tokens ?? mostInput,
    reply?.usage?.completion_tokens ?? request.max_tokens,
    gateway?.cost,
  );
  return text;
}

// The answer, or null if it was refused, cut off or not in the shape we asked for.
function usableText(reply: Reply, schema?: Record<string, unknown>): string | null {
  const answer = reply.choices?.[0];
  const text = answer?.message?.content;
  if (answer?.finish_reason !== "stop" || answer.message?.refusal || typeof text !== "string" || !text.trim()) return null;
  if (!schema) return text;
  try {
    return matchesSchema(JSON.parse(text), schema) ? text : null;
  } catch {
    return null;
  }
}

// The open model if this use is switched on and everything about it is right; otherwise Claude.
export async function openModelFirst(
  input: OpenInput & { use: AiUse | undefined; hasImages: boolean },
  deps: OpenDeps,
  claude: () => Promise<string>,
  switches: Switches = SWITCHES,
): Promise<string> {
  const model = chosenModel(input.use, switches);
  if (!model || input.hasImages || !deps.apiKey) return claude();
  let text: string | null = null;
  try {
    if (!hasPersonalDetails(input.prompt, await deps.personName())) text = await askOpenModel(model, input, deps);
  } catch {
    text = null;
  }
  return text ?? claude();
}
