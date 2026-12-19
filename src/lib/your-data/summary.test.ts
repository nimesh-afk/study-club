import { test } from "node:test";
import assert from "node:assert/strict";
import { summaryHtml, type SummaryInput } from "./summary.ts";

const base: SummaryInput = {
  name: "Test",
  yearLevel: 12,
  plan: "Premium",
  addedOn: "1 Jan 2027",
  consentOn: "1 Jan 2027",
  selfAgreedOn: null,
  madeOn: "2 Jan 2027",
  reviewQuestions: 30,
  studyDays: 4,
  subjects: [
    {
      name: "Chemistry",
      topics: [
        { title: "Fuels", stage: "Practising", tried: 10, right: 7, passedOn: "1 Jan 2027" },
        { title: "Cells", stage: "Not started", tried: 0, right: 0, passedOn: null },
      ],
    },
  ],
};

test("shows progress, and a dash where nothing has been tried", () => {
  const html = summaryHtml(base);
  assert.match(html, /<td>Fuels<\/td><td>Practising<\/td><td>7 of 10<\/td><td>1 Jan 2027<\/td>/);
  assert.match(html, /<td>Cells<\/td><td>Not started<\/td><td>–<\/td><td>–<\/td>/);
});

test("a name can't put code in the page", () => {
  const html = summaryHtml({ ...base, name: `<script>alert("x")</script>` });
  assert.ok(!html.includes("<script>"));
});
