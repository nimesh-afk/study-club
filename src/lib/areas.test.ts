// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { areaLabeller, groupByArea } from "./areas.ts";

const t = (unit: string | null, area_of_study: string) => ({ unit, area_of_study });

test("areas are numbered within each unit", () => {
  const topics = [t("Unit 3", "Energy"), t("Unit 3", "Energy"), t("Unit 3", "Rates"), t("Unit 4", "Organic")];
  const label = areaLabeller(topics, "Area of study");
  assert.equal(label(topics[1]).short, "Unit 3 · Area of study 1");
  assert.equal(label(topics[2]).full, "Unit 3 · Area of study 2: Rates");
  assert.equal(label(topics[3]).short, "Unit 4 · Area of study 1");
  assert.deepEqual(groupByArea(topics, "Area of study").map((g) => g.topics.length), [2, 1, 1]);
});

test("no number when an area runs across units", () => {
  const topics = [t("Unit 3", "Functions"), t("Unit 3", "Calculus"), t("Unit 4", "Calculus")];
  assert.equal(areaLabeller(topics, "Area of study")(topics[2]).short, "Unit 4 · Area of study: Calculus");
});

test("no number for strands without units", () => {
  const topics = [t(null, "Number"), t(null, "Algebra")];
  assert.equal(areaLabeller(topics, "Strand")(topics[0]).full, "Strand: Number");
});
