import test from "node:test";
import assert from "node:assert/strict";
import { checksum, equal, allPass, validProgress } from "../src/lib/state.js";

test("checksum is stable and distinguishes source changes", () => {
  assert.equal(checksum("hello"), "4f9f2cab");
  assert.notEqual(checksum("hello"), checksum("hello!"));
});
test("deep result comparison does not depend on object key order", () => {
  assert.ok(equal({ a: 1, b: [true, null] }, { b: [true, null], a: 1 }));
  assert.ok(!equal(1, true));
  assert.ok(!equal([1], { 0: 1 }));
});
test("empty or malformed reports cannot pass", () => {
  assert.equal(allPass(null), false);
  assert.equal(allPass({ results: [] }), false);
  assert.equal(allPass({ results: [{ passed: false }] }), false);
  assert.equal(allPass({ results: [{ passed: true }] }), true);
});
test("valid progress is portable but malformed imports reject", () => {
  const progress = {
    version: 1,
    current: 0,
    language: "javascript",
    focus: false,
    records: {},
  };
  assert.ok(validProgress(progress));
  assert.ok(!validProgress({ ...progress, current: 5000 }));
  assert.ok(!validProgress({ ...progress, records: { "01": { stage: 0 } } }));
});
