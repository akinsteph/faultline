import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { run } from "../scripts/check.mjs";
import { checksum } from "../src/lib/state.js";
// Synthetic test fixture. No learner mission solution is distributed.
const fixture = {
  id: "fixture",
  tests: [
    { name: "one", input: { x: 2 }, expected: { x: 2 } },
    { name: "two", input: { x: 0 }, expected: { x: 0 } },
  ],
  incidents: [{ name: "negative", input: { x: -2 }, expected: { x: -2 } }],
};
const cases = [
  ["javascript", "node", "function solve(data){return data;}"],
  ["python", "python3", "def solve(data):\n    return data\n"],
  ["php", "php", "<?php function solve($data){return $data;}"],
  [
    "go",
    "go",
    "package main\nfunc solve(data map[string]any) any{return data}\n",
  ],
];
for (const [language, exe, code] of cases) {
  const available =
    spawnSync(exe, [language === "go" ? "version" : "--version"], {
      encoding: "utf8",
      timeout: 5000,
    }).status === 0;
  test(
    language + " local runner normal and incident reports",
    { skip: !available },
    () => {
      for (const phase of ["normal", "incident"]) {
        const report = run(fixture, language, code, phase);
        assert.equal(report.checksum, checksum(code));
        assert.equal(report.phase, phase);
        assert.ok(report.results.every((t) => t.passed));
      }
    },
  );
}
test("runner exposes incorrect outputs", () => {
  const report = run(
    fixture,
    "javascript",
    "function solve(){return null;}",
    "normal",
  );
  assert.ok(report.results.every((result) => !result.passed));
});
test("design labs cannot be executed through local CLI", () => {
  assert.throws(() =>
    run({ ...fixture, mode: "design" }, "javascript", "", "normal"),
  );
});
