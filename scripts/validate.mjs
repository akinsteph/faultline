import {
  missions,
  chapters,
  scenes,
  bookIndex,
  sourceByRef,
} from "../src/data/index.js";

export function validateCurriculum() {
  const errors = [];
  const expect = (condition, message) => {
    if (!condition) errors.push(message);
  };
  expect(missions.length > 0, "No missions");
  const ids = new Set(missions.map((m) => m.id));
  expect(ids.size === missions.length, "Duplicate mission IDs");
  let codeTests = 0,
    designChecks = 0,
    conceptCards = 0;
  for (let i = 0; i < missions.length; i++) {
    const m = missions[i],
      prefix = "Mission " + m.id + ": ";
    expect(Number(m.id) === i + 1, prefix + "IDs must remain contiguous.");
    expect(typeof chapters[m.act] === "string", prefix + "Invalid act.");
    for (const field of [
      "title",
      "topic",
      "story",
      "invariant",
      "contract",
      "defense",
      "extension",
    ])
      expect(
        typeof m[field] === "string" && m[field].trim(),
        prefix + "Missing " + field,
      );
    expect(
      Array.isArray(m.learn) && m.learn.length > 0,
      prefix + "No learning points.",
    );
    expect(
      Array.isArray(m.quiz?.choices) &&
        Number.isInteger(m.quiz.answer) &&
        m.quiz.answer >= 0 &&
        m.quiz.answer < m.quiz.choices.length,
      prefix + "Invalid quiz.",
    );
    expect(
      Array.isArray(m.trace) && m.trace.length > 1,
      prefix + "Invalid trace.",
    );
    const scene = scenes[m.id];
    expect(
      scene?.nodes.length === 3 && scene.frames.length === m.trace.length,
      prefix + "Invalid scene.",
    );
    for (const frame of scene?.frames || [])
      expect(
        frame.values.length === scene.nodes.length,
        prefix + "Frame length differs from node count.",
      );
    const cases = [...(m.tests || []), ...(m.incidents || [])];
    expect(
      m.tests?.length >= 2 && m.incidents?.length >= 2,
      prefix + "Requires at least two normal and two incident tests.",
    );
    for (const c of cases)
      expect(
        typeof c.name === "string" &&
          Object.hasOwn(c, "input") &&
          Object.hasOwn(c, "expected"),
        prefix + "Malformed case.",
      );
    if (m.mode === "design") {
      designChecks += cases.length;
      conceptCards += m.concept_cards?.length || 0;
      expect(
        m.plans?.length === 3 &&
          m.plans.some((p) => p.checks.every(Boolean)) &&
          m.plans.every(
            (p) =>
              p.checks.length === cases.length &&
              p.checks.every((c) => typeof c === "boolean"),
          ),
        prefix + "Invalid candidate checks.",
      );
    } else codeTests += cases.length;
    for (const ref of m.book_refs || [])
      expect(
        !!sourceByRef[ref] && sourceByRef[ref].missions.includes(m.id),
        prefix + "Missing reciprocal chapter reference " + ref,
      );
  }
  for (const book of bookIndex)
    for (const c of book.chapters) {
      expect(c.missions?.length > 0, "Unmapped chapter " + c.ref);
      for (const id of c.missions || [])
        expect(
          ids.has(id) && missions[Number(id) - 1].book_refs?.includes(c.ref),
          "Invalid chapter mapping " + c.ref + " -> " + id,
        );
    }
  if (errors.length) throw new Error(errors.join("\n"));
  return {
    missions: missions.length,
    chapters: Object.keys(sourceByRef).length,
    codeTests,
    designChecks,
    conceptCards,
  };
}
if (process.argv[1]?.endsWith("validate.mjs"))
  console.log("Curriculum validated:", validateCurriculum());
