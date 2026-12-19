// The file a parent downloads about their child: one web page that opens on any phone or
// computer. It only holds what a parent may already see in the app (CLAUDE.md 6.2), and
// says what else is kept. Pure function, no I/O.
export type SummaryTopic = { title: string; stage: string; tried: number; right: number; passedOn: string | null };
export type SummaryInput = {
  name: string;
  yearLevel: number | null;
  plan: string;
  addedOn: string;
  consentOn: string | null;
  selfAgreedOn: string | null;
  madeOn: string;
  reviewQuestions: number;
  studyDays: number;
  subjects: { name: string; topics: SummaryTopic[] }[];
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function summaryHtml(s: SummaryInput): string {
  const e = escapeHtml;
  const row = (label: string, value: string) => `<tr><th scope="row">${e(label)}</th><td>${e(value)}</td></tr>`;
  const subjects = s.subjects
    .map(
      (subject) => `<h2>${e(subject.name)}</h2>
<table><thead><tr><th>Topic</th><th>Stage</th><th>Questions right</th><th>Quiz passed</th></tr></thead><tbody>
${subject.topics
  .map(
    (t) =>
      `<tr><td>${e(t.title)}</td><td>${e(t.stage)}</td><td>${t.tried ? `${t.right} of ${t.tried}` : "–"}</td><td>${e(t.passedOn ?? "–")}</td></tr>`,
  )
  .join("\n")}
</tbody></table>`,
    )
    .join("\n");
  return `<!doctype html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Study Club: ${e(s.name)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%;margin:.5rem 0 1.5rem;font-size:.9rem}th,td{border:1px solid #ccc;padding:.4rem;text-align:left;vertical-align:top}</style>
</head><body>
<h1>Study Club: ${e(s.name)}</h1>
<p>Made on ${e(s.madeOn)}.</p>
<table><tbody>
${row("Name in the app", s.name)}
${row("Year level", s.yearLevel ? `Year ${s.yearLevel}` : "–")}
${row("Plan", s.plan)}
${row("Subjects", s.subjects.map((x) => x.name).join(", ") || "None")}
${row("Account made", s.addedOn)}
${s.selfAgreedOn ? row("Agreed for themself (16 or over)", s.selfAgreedOn) : row("Parent or guardian agreed", s.consentOn ?? "–")}
${row("Daily review questions answered", String(s.reviewQuestions))}
${row("Days studied", String(s.studyDays))}
</tbody></table>
${subjects}
<h2>What else we keep</h2>
<p>This file has what parents can see in the app. We also keep your child's log-in email, quiz answers, explanations and notes, flagged questions, feedback about the app, answer times and ratings, and any alerts asking a mentor to check in. Those aren't in this file because some of it is your child's own writing. To ask for it, or to fix something, talk to your mentor or the club admin. The privacy page in the app says how long each thing is kept.</p>
</body></html>
`;
}
