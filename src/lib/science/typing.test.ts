import { test } from "node:test";
import assert from "node:assert/strict";
import { formatScience, type ScienceNode } from "./format.ts";
import { readTyped, replaceArrows, symbolHelp } from "./typing.ts";

// Shows subscripts as {…} and superscripts as <…>.
const show = (nodes: ScienceNode[]): string =>
  nodes.map((n) => (typeof n === "string" ? n : n.as === "sub" ? `{${show(n.nodes)}}` : `<${show(n.nodes)}>`)).join("");
const preview = (text: string) => show(formatScience(readTyped(text)));

test("arrows typed with ordinary characters", () => {
  assert.equal(replaceArrows("A -> B"), "A → B");
  assert.equal(replaceArrows("A --> B"), "A → B");
  assert.equal(replaceArrows("A <=> B <-> C"), "A ⇌ B ⇌ C");
  assert.equal(replaceArrows("x >= 2, x <= 3, a - b > c"), "x >= 2, x <= 3, a - b > c");
  // Typed one character at a time.
  let box = "";
  for (const c of "A <-> B") box = replaceArrows(box + c);
  assert.equal(box, "A ⇌ B");
});

test("what students type looks like the real equation", () => {
  const cases: [string, string][] = [
    ["C6H12O6(aq) -> 2C2H5OH(aq) + 2CO2(g)", "C{6}H{12}O{6}(aq) → 2C{2}H{5}OH(aq) + 2CO{2}(g)"],
    ["2H2O(l) -> O2(g) + 4H+(aq) + 4e-", "2H{2}O(l) → O{2}(g) + 4H<+>(aq) + 4e<−>"],
    ["O2 + 2H2O + 4e- -> 4OH-(aq)", "O{2} + 2H{2}O + 4e<−> → 4OH<−>(aq)"],
    ["Cr2O7^2-(aq) + 14H+ + 6e-", "Cr{2}O{7}<2−>(aq) + 14H<+> + 6e<−>"],
    ["CH3COO- + H3O+", "CH{3}COO<−> + H{3}O<+>"],
    ["CH3-CH3 and R-CH3", "CH{3}-CH{3} and R-CH{3}"],
    ["e^(2x) - 3", "e<2x> - 3"],
    ["2i - j + 3k", "2i - j + 3k"],
    ["v = 3.0 × 10^8 m s^-1", "v = 3.0 × 10<8> m s<−1>"],
  ];
  for (const [typed, seen] of cases) assert.equal(preview(typed), seen, typed);
});

test("ordinary sentences don't change", () => {
  for (const text of ["High temperature would denature the enzymes.", "a well-known rate - slower", "Section B"])
    assert.equal(preview(text), text);
});

test("symbol keys only where answers use symbols", () => {
  assert.ok(symbolHelp("CHEM34"));
  assert.ok(symbolHelp("METH34"));
  assert.ok(symbolHelp("SPEC34"));
  assert.ok(symbolHelp("PHYS34"));
  assert.equal(symbolHelp("PSYC34"), null);
});
