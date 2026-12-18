import { test } from "node:test";
import assert from "node:assert/strict";
import { FEEDBACK_MAX_CHARS, WHOLE_APP, areaFromPath, areasFor, feedbackProblem, isStatus } from "./feedback.ts";

test("the form starts on the part of the app the person came from", () => {
  assert.equal(areaFromPath("student", "/student"), "Home page");
  assert.equal(areaFromPath("student", "/student/topics/abc/checkpoint"), "Quizzes");
  assert.equal(areaFromPath("student", "/student/topics/abc/explain"), "Teach this topic");
  assert.equal(areaFromPath("student", "/student/review"), "Daily review");
  assert.equal(areaFromPath("parent", "/parent"), "Parent page");
  assert.equal(areaFromPath("mentor", "/mentor/questions/abc"), "Topics and questions");
  assert.equal(areaFromPath("student", "https://example.com"), WHOLE_APP);
});

test("every starting area is one that person can choose", () => {
  const paths = ["/student", "/student/review", "/x/checkpoint", "/x/explain", "/parent", "/mentor/notes", "/mentor/ranking", "/mentor/sources", ""];
  for (const role of ["student", "parent", "mentor"] as const)
    for (const path of paths) assert.ok(areasFor(role).includes(areaFromPath(role, path)), `${role} ${path}`);
});

test("a suggestion needs an area of the sender's own and some text, not too long", () => {
  assert.equal(feedbackProblem("student", "Quizzes", "Add a timer"), null);
  assert.ok(feedbackProblem("student", "Quizzes", ""));
  assert.ok(feedbackProblem("student", "Quizzes", "x".repeat(FEEDBACK_MAX_CHARS + 1)));
  assert.ok(feedbackProblem("parent", "Quizzes", "Add a timer"));
});

test("only known statuses", () => {
  assert.equal(isStatus("done"), true);
  assert.equal(isStatus("deleted"), false);
});
