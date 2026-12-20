import test from "node:test";
import assert from "node:assert/strict";
import { validateCurriculum } from "../scripts/validate.mjs";
import { missions } from "../src/data/index.js";
import { deriveTrace } from "../src/lib/trace.js";

test("every chapter and mission maps to valid tests and scenes", () => {
  const result = validateCurriculum();
  assert.ok(result.missions >= 115);
  assert.ok(result.chapters >= 87);
  assert.ok(result.codeTests >= 160);
  assert.ok(result.designChecks >= 300);
  assert.ok(result.conceptCards >= 246);
});
test("every trace frame resolves and contains matching node states", () => {
  for (const m of missions)
    for (let i = 0; i < m.trace.length; i++) {
      const model = deriveTrace(m, { trace: i, prediction: m.quiz.answer }, 1);
      assert.equal(model.index, i);
      assert.equal(model.nodes.length, 3);
      assert.equal(model.edges.length, 2);
      assert.ok(model.allowed);
      assert.equal(model.event, m.trace[i]);
      assert.equal(model.nodes.map((n) => n.value).length, 3);
    }
});
test("render semantics encode hub paths and a partition", () => {
  const m = missions[0],
    model = deriveTrace(m, { trace: 1, prediction: m.quiz.answer }, 1);
  assert.deepEqual(model.order, [0, 2, 1]);
  assert.deepEqual(model.directions, ["right", "left"]);
  const partition = missions[22],
    broken = deriveTrace(
      partition,
      { trace: 1, prediction: partition.quiz.answer },
      1,
    );
  assert.ok(broken.broken);
  assert.ok(broken.edges.every((e) => e.broken));
});
