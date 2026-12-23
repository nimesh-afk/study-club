import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AI_CHOICE,
  FAMILIES_TOLD,
  GATEWAY_URL,
  HOSTS,
  askOpenModel,
  buildOpenRequest,
  chosenModel,
  hasPersonalDetails,
  openModelFirst,
  refusal,
  type AiUse,
  type OpenDeps,
  type OpenUsage,
  type Switches,
} from "./open-models.ts";
import { OPEN_MODELS, type OpenModel } from "./models.ts";
import { MARKED_ANSWERS_SCHEMA } from "./prompts/mark-answers.ts";

const USES: AiUse[] = ["drafting", "marking", "feedback"];
const MODELS: OpenModel[] = ["kimi", "deepseek"];
const GOOD = JSON.stringify({ answers: [{ number: 1, correct: true, feedback: "Well done.", concern: false }] });
const INPUT = { system: ["SAFETY", "TASK"], prompt: "<student_answer>Le Chatelier</student_answer>", schema: MARKED_ANSWERS_SCHEMA, maxTokens: 1000 };
const ON: Switches = { choice: { drafting: "deepseek", marking: "deepseek", feedback: "kimi" }, familiesTold: true };

type Any = Record<string, unknown>;
// A Gateway reply that kept to every limit; each test breaks one thing.
function reply(change: { gateway?: Any; attempt?: Any; message?: Any; finish?: string } = {}) {
  return {
    choices: [
      {
        finish_reason: change.finish ?? "stop",
        message: {
          content: GOOD,
          provider_metadata: {
            gateway: {
              cost: "0.0004",
              enabledZeroDataRetention: true,
              routing: {
                finalProvider: "baseten",
                modelAttempts: [
                  { providerAttempts: [{ provider: "baseten", inferenceEndpoint: { scope: "zone", geoRegion: "us" }, ...change.attempt }] },
                ],
              },
              ...change.gateway,
            },
          },
          ...change.message,
        },
      },
    ],
    usage: { prompt_tokens: 500, completion_tokens: 100 },
  };
}

function fake(answer: () => Response | Promise<Response>) {
  const sent: { url: string; init: RequestInit; body: Any }[] = [];
  const recorded: OpenUsage[] = [];
  const deps: OpenDeps = {
    apiKey: "test-key",
    fetch: (async (url: string, init: RequestInit) => {
      sent.push({ url, init, body: JSON.parse(init.body as string) });
      return answer();
    }) as unknown as typeof fetch,
    personName: async () => "Testname",
    record: async (usage) => void recorded.push(usage),
  };
  return { deps, sent, recorded };
}
const ok = (body: unknown = reply()) => fake(() => Response.json(body));

// ---- Nothing changes with the switches off ----

test("every use is set to Claude, and families haven't been told", () => {
  for (const use of USES) {
    assert.equal(AI_CHOICE[use], "claude");
    assert.equal(chosenModel(use), null);
  }
  assert.equal(FAMILIES_TOLD, false);
});

test("switches off: Claude answers, nothing is sent, looked up or recorded", async () => {
  for (const use of [...USES, undefined]) {
    const { deps, sent, recorded } = ok();
    let looked = 0;
    deps.personName = async () => (looked++, "Testname");
    let asked = 0;
    const text = await openModelFirst({ ...INPUT, use, hasImages: false }, deps, async () => (asked++, "from Claude"));
    assert.equal(text, "from Claude");
    assert.deepEqual([asked, sent.length, recorded.length, looked], [1, 0, 0, 0]);
  }
});

test("switches off: Claude's own errors still reach the caller", async () => {
  const declined = new Error("declined");
  await assert.rejects(
    openModelFirst({ ...INPUT, use: "marking", hasImages: false }, ok().deps, () => Promise.reject(declined)),
    (error) => error === declined,
  );
});

test("a student's work stays on Claude until families are told, even with a switch on", () => {
  const early = { ...ON, familiesTold: false };
  assert.equal(chosenModel("marking", early), null);
  assert.equal(chosenModel("feedback", early), null);
  assert.equal(chosenModel("drafting", early), "deepseek"); // no student work in it
  assert.equal(chosenModel("marking", ON), "deepseek");
  assert.equal(chosenModel(undefined, ON), null);
});

// ---- A request without the limits is refused ----

test("our own requests carry every limit, the safety prompt first, and no account details", async () => {
  for (const model of MODELS) {
    const request = buildOpenRequest(model, INPUT);
    assert.equal(refusal(request), null);
    assert.deepEqual(request.providerOptions.gateway, {
      zeroDataRetention: true,
      disallowPromptTraining: true,
      only: ["baseten"],
      inferenceRegion: { scope: "zone", geoRegion: "us" },
    });
    assert.ok(request.messages[0].content.startsWith("SAFETY"));

    const { deps, sent } = ok();
    await askOpenModel(model, INPUT, deps);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, GATEWAY_URL);
    assert.deepEqual(sent[0].body, JSON.parse(JSON.stringify(request)));
    assert.deepEqual(Object.keys(sent[0].init.headers as Any).sort(), ["Authorization", "Content-Type"]);
    assert.ok(!JSON.stringify(sent[0].body).includes("Testname"));
  }
});

test("a request missing any one limit is refused", () => {
  const request = () => JSON.parse(JSON.stringify(buildOpenRequest("deepseek", INPUT)));
  const breakIt: ((r: ReturnType<typeof request>) => void)[] = [
    (r) => delete r.providerOptions,
    (r) => delete r.providerOptions.gateway,
    (r) => delete r.providerOptions.gateway.zeroDataRetention,
    (r) => (r.providerOptions.gateway.zeroDataRetention = false),
    (r) => (r.providerOptions.gateway.zeroDataRetention = "true"),
    (r) => delete r.providerOptions.gateway.disallowPromptTraining,
    (r) => (r.providerOptions.gateway.disallowPromptTraining = false),
    (r) => delete r.providerOptions.gateway.inferenceRegion,
    (r) => (r.providerOptions.gateway.inferenceRegion = { scope: "zone", geoRegion: "ap" }),
    (r) => delete r.providerOptions.gateway.only,
    (r) => (r.providerOptions.gateway.only = []),
    (r) => (r.providerOptions.gateway.models = ["openai/other"]),
    (r) => (r.model = "someone/else"),
  ];
  for (const change of breakIt) {
    const r = request();
    change(r);
    assert.notEqual(refusal(r), null, change.toString());
  }
  assert.notEqual(refusal(null), null);
});

// ---- An unlisted host is never used ----

test("no listed host is a company based in China, and unlisted hosts are refused", () => {
  for (const model of MODELS) {
    for (const host of ["alibaba", "deepseek", "moonshotai", "novita", "deepinfra", "Baseten"]) {
      assert.ok(!HOSTS[model].includes(host));
      assert.equal(refusal(buildOpenRequest(model, INPUT, [host])), "host not on the list");
      assert.equal(refusal(buildOpenRequest(model, INPUT, ["baseten", host])), "host not on the list");
    }
    assert.equal(refusal(buildOpenRequest(model, INPUT, [])), "no hosts listed");
  }
});

test("a reply that doesn't prove the limits were kept is thrown away, but its cost is counted", async () => {
  const bad = {
    "another host": reply({ gateway: { routing: { finalProvider: "novita", modelAttempts: [] } } }),
    "another host was tried first": reply({
      gateway: {
        routing: {
          finalProvider: "baseten",
          modelAttempts: [
            {
              providerAttempts: [
                { provider: "deepinfra", inferenceEndpoint: { geoRegion: "us" } },
                { provider: "baseten", inferenceEndpoint: { geoRegion: "us" } },
              ],
            },
          ],
        },
      },
    }),
    "no attempts listed": reply({ gateway: { routing: { finalProvider: "baseten" } } }),
    "retention not confirmed": reply({ gateway: { enabledZeroDataRetention: undefined } }),
    "another region": reply({ attempt: { inferenceEndpoint: { geoRegion: "ap" } } }),
    "no region": reply({ attempt: { inferenceEndpoint: undefined } }),
    "no details at all": reply({ message: { provider_metadata: undefined } }),
  };
  const log = console.error;
  console.error = () => {};
  try {
    for (const [why, body] of Object.entries(bad)) {
      const { deps, recorded } = ok(body);
      const text = await openModelFirst({ ...INPUT, use: "marking", hasImages: false }, deps, async () => "from Claude", ON);
      assert.equal(text, "from Claude", why);
      assert.equal(recorded.length, 1, why);
      assert.equal(recorded[0].used, false, why);
      assert.ok(recorded[0].costCents > 0, why);
    }
  } finally {
    console.error = log;
  }
});

// ---- It falls back to Claude ----

test("switched on and all in order: the open model answers, and model, host and cost are recorded", async () => {
  const { deps, recorded } = ok();
  const text = await openModelFirst(
    { ...INPUT, use: "marking", hasImages: false },
    deps,
    () => assert.fail("Claude shouldn't be asked"),
    ON,
  );
  assert.equal(text, GOOD);
  assert.equal(recorded.length, 1);
  const { costCents, ...rest } = recorded[0];
  assert.deepEqual(rest, { model: OPEN_MODELS.deepseek, host: "baseten", inputTokens: 500, outputTokens: 100, used: true });
  assert.ok(Math.abs(costCents - 0.04) < 1e-9);
});

test("falls back to Claude when the open model can't give a usable answer", async () => {
  const cases: Record<string, () => Response | Promise<Response>> = {
    "no listed host available (400)": () => new Response("{}", { status: 400 }),
    "server error (503)": () => new Response("busy", { status: 503 }),
    "no connection or timed out": () => Promise.reject(new DOMException("too slow", "TimeoutError")),
    "not JSON": () => new Response("<html>"),
    "null reply": () => Response.json(null),
    "empty reply": () => Response.json({}),
    "cut off": () => Response.json(reply({ finish: "length" })),
    declined: () => Response.json(reply({ message: { refusal: "No." } })),
    "answer isn't JSON": () => Response.json(reply({ message: { content: "Correct!" } })),
    "answer has the wrong shape": () => Response.json(reply({ message: { content: '{"answers":[{"number":1,"correct":"yes"}]}' } })),
  };
  const log = console.error;
  console.error = () => {};
  try {
    for (const [why, answer] of Object.entries(cases)) {
      const { deps, recorded } = fake(answer);
      const text = await openModelFirst({ ...INPUT, use: "marking", hasImages: false }, deps, async () => "from Claude", ON);
      assert.equal(text, "from Claude", why);
      // Anything that may have run is counted; a request that was turned down cost nothing.
      assert.equal(recorded.length, why.includes("400") ? 0 : 1, why);
      assert.ok(recorded.every((r) => !r.used), why);
    }
  } finally {
    console.error = log;
  }
});

test("goes straight to Claude: no key, photos, a name that can't be checked, or personal details", async () => {
  const cases: [string, Partial<OpenDeps>, Partial<typeof INPUT & { hasImages: boolean }>][] = [
    ["no key", { apiKey: undefined }, {}],
    ["blank key", { apiKey: "" }, {}],
    ["photos", {}, { hasImages: true }],
    ["name lookup failed", { personName: () => Promise.reject(new Error("db")) }, {}],
    ["name in the answer", {}, { prompt: "I'm TESTNAME and I think it's osmosis" }],
    ["email", {}, { prompt: "ask me at someone@example.com" }],
    ["account id", {}, { prompt: "3f2504e0-4f89-41d3-9a0c-0305e82c3301" }],
    ["school", {}, { prompt: "we did this at Banksia Hills Secondary College" }],
  ];
  for (const [why, change, input] of cases) {
    const { deps, sent } = ok();
    const text = await openModelFirst(
      { ...INPUT, use: "marking", hasImages: false, ...input },
      { ...deps, ...change },
      async () => "from Claude",
      ON,
    );
    assert.equal(text, "from Claude", why);
    assert.equal(sent.length, 0, why);
  }
});

test("personal details: names as whole words only, ordinary course text is fine", () => {
  assert.equal(hasPersonalDetails("The reaction is exothermic, so high school students see ΔH < 0.", "Theo"), false);
  assert.equal(hasPersonalDetails("José said the rate rises", "José Test"), true);
  assert.equal(hasPersonalDetails("A year 12 student at a secondary college timed the reaction.", null), false);
  assert.equal(hasPersonalDetails("I go to Banksia High", null), true);
});
