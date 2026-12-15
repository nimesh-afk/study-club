// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { isFigurePathFor } from "./figures.ts";

const Q = "6f1c2a3b-1111-4222-8333-944455556666";
const F = "0a1b2c3d-aaaa-4bbb-8ccc-ddddeeeeffff";

test("a figure path must sit in the question's own folder", () => {
  assert.equal(isFigurePathFor(Q, `${Q}/${F}.png`), true);
  assert.equal(isFigurePathFor(Q, `${Q}/${F}.JPG`), true);
  assert.equal(isFigurePathFor(Q, `${F}/${F}.png`), false);
  assert.equal(isFigurePathFor(Q, `${Q}/../secret.png`), false);
  assert.equal(isFigurePathFor(Q, `${Q}/${F}.pdf`), false);
  assert.equal(isFigurePathFor(Q, `${Q}/${F}/x.png`), false);
});
