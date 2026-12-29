import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { missions } from "../src/data/index.js";
import { sampleFor, sampleLanguages } from "../src/data/samples/index.js";
import { langNames } from "../src/lib/state.js";
import { run } from "../scripts/check.mjs";

const codingMissions = missions.filter((mission) => mission.mode !== "design");
const languages = {
  javascript: "node",
  php: "php",
  python: "python3",
  go: "go",
};

test("each coding mission has a sample answer in every language, and design missions have none", () => {
  assert.deepEqual(
    Object.keys(sampleLanguages).sort(),
    Object.keys(langNames).sort(),
  );
  for (const language of Object.keys(languages)) {
    assert.deepEqual(
      Object.keys(sampleLanguages[language]).sort(),
      codingMissions.map((m) => m.id).sort(),
    );
    for (const mission of missions) {
      const sample = sampleFor(mission.id, language);
      if (mission.mode === "design") assert.equal(sample, null);
      else {
        assert.ok(sample.code.trim().length > 30, mission.id + " " + language);
        assert.ok(sample.explanation.trim().length > 30, mission.id);
      }
    }
  }
  assert.equal(sampleFor("missing", "javascript"), null);
  assert.equal(sampleFor("01", "missing"), null);
});

for (const [language, executable] of Object.entries(languages)) {
  const available =
    spawnSync(executable, [language === "go" ? "version" : "--version"], {
      encoding: "utf8",
      timeout: 10000,
    }).status === 0;
  test(
    language + " samples pass all normal and incident cases",
    { skip: !available && !process.env.CI },
    () => {
      assert.ok(available, executable + " is required in CI");
      for (const mission of codingMissions) {
        // Group both phases to compile Go just once per sample.
        const cases = [...mission.tests, ...mission.incidents];
        const report = run(
          { ...mission, tests: cases },
          language,
          sampleFor(mission.id, language).code,
          "normal",
        );
        for (const result of report.results) {
          assert.ok(
            result.passed,
            mission.id +
              " / " +
              result.name +
              ": " +
              (result.error ?? "") +
              " actual=" +
              JSON.stringify(result.actual),
          );
        }
      }
    },
  );
}

test("walkthroughs explain each nonblank line of every sample without drifting from the source", async () => {
  const { walkthroughFor } = await import("../src/data/samples/walkthrough.js");
  let count = 0;
  for (const language of Object.keys(languages)) {
    for (const mission of missions) {
      const rows = await walkthroughFor(mission.id, language);
      if (mission.mode === "design") {
        assert.equal(rows, null);
        continue;
      }
      const sample = sampleFor(mission.id, language);
      const expected = sample.code
        .split("\n")
        .map((source, index) => ({ line: index + 1, source }))
        .filter(({ source }) => source.trim());
      assert.ok(Array.isArray(rows), mission.id + " " + language);
      assert.deepEqual(
        rows.map(({ line, source }) => ({ line, source })),
        expected,
        mission.id + " " + language,
      );
      for (const { note, line } of rows) {
        assert.ok(
          typeof note === "string" && note.trim().length >= 20,
          mission.id + " " + language + " line " + line,
        );
      }
      count += rows.length;
    }
  }
  assert.ok(count > 2000);
  assert.equal(await walkthroughFor("missing", "javascript"), null);
  assert.equal(await walkthroughFor("01", "missing"), null);
});
