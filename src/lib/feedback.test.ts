import { test } from "node:test";
import assert from "node:assert/strict";
import { FEEDBACK_MAX_CHARS, WHOLE_APP, areaFromPath, deviceName, feedbackProblem, isStatus, readPage, readSpot, topicIdIn } from "./feedback.ts";

const ID = "11111111-1111-4111-8111-111111111111";

test("pages are named in words", () => {
  assert.equal(areaFromPath("student", "/student"), "Home page");
  assert.equal(areaFromPath("student", `/student/topics/${ID}/checkpoint`), "Quiz");
  assert.equal(areaFromPath("student", `/student/topics/${ID}`), "Topic page");
  assert.equal(areaFromPath("student", "/student/review"), "Daily review");
  assert.equal(areaFromPath("parent", "/parent"), "Parent page");
  assert.equal(areaFromPath("admin", "/mentor/people"), "People");
  assert.equal(areaFromPath("student", "/feedback"), "Feedback");
  assert.equal(areaFromPath("student", "/somewhere"), WHOLE_APP);
});

test("a page is one of our paths, without what follows the ?", () => {
  assert.equal(readPage("/student/review?subject=CHEM34&after=3"), "/student/review");
  for (const bad of ["https://example.com", "//example.com", "student", "", null, 5, `/${"x".repeat(300)}`]) assert.equal(readPage(bad), null);
  assert.equal(topicIdIn(`/student/topics/${ID}/checkpoint`), ID);
  assert.equal(topicIdIn("/student"), null);
});

test("a spot from the browser is checked and tidied", () => {
  const good = { label: " Daily review ", x: 0.51239, y: 0, width: 375, height: 812 };
  assert.deepEqual(readSpot({ ...good, extra: "dropped" }), { label: "Daily review", x: 0.512, y: 0, width: 375, height: 812 });
  assert.equal(readSpot({ ...good, label: "x".repeat(500) })?.label.length, 120);
  for (const bad of [null, "x", {}, { ...good, x: 2 }, { ...good, y: NaN }, { ...good, width: 0 }, { ...good, label: "" }]) assert.equal(readSpot(bad), null);
});

test("devices in words", () => {
  const safari = "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/604.1";
  assert.equal(deviceName(`Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) ${safari}`, true), "iPhone, Safari");
  assert.equal(deviceName(`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${safari}`, true), "iPad, Safari");
  assert.equal(deviceName(`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${safari}`, false), "Mac, Safari");
  assert.equal(deviceName("Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0", false), "Windows, Edge");
  assert.equal(deviceName("", false), "Other device, other browser");
});

test("a suggestion needs some text, not too long", () => {
  assert.equal(feedbackProblem("Add a timer"), null);
  assert.ok(feedbackProblem(""));
  assert.ok(feedbackProblem("x".repeat(FEEDBACK_MAX_CHARS + 1)));
});

test("only known statuses", () => {
  assert.equal(isStatus("doing"), true);
  assert.equal(isStatus("deleted"), false);
});
