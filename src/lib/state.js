import { missions } from "../data/index.js";
export const stages = ["Learn", "Predict", "Build", "Break", "Defend"];
export const langNames = {
  javascript: "JavaScript",
  php: "PHP",
  python: "Python",
  go: "Go",
};
export const extensions = {
  javascript: "js",
  php: "php",
  python: "py",
  go: "go",
};
export const starters = {
  javascript:
    "function solve(data) {\n  // Write your solution here.\n  return null;\n}",
  python:
    "def solve(data):\n    # Write your solution here.\n    return None\n",
  php: "<?php\nfunction solve($data) {\n    // $data is an associative array.\n    // Return (object)[] for an empty JSON object.\n    return null;\n}\n",
  go: "package main\n\n// JSON numbers arrive as float64.\nfunc num(v any) int { return int(v.(float64)) }\nfunc obj(v any) map[string]any { return v.(map[string]any) }\nfunc arr(v any) []any { return v.([]any) }\n\nfunc solve(data map[string]any) any {\n    // Write your solution here.\n    return nil\n}\n",
};
const key = "faultline-v1";
const fresh = () => ({
  version: 1,
  current: 0,
  language: "javascript",
  focus: false,
  records: {},
});
export let state = fresh();
try {
  const x = JSON.parse(localStorage.getItem(key));
  if (validProgress(x)) state = x;
} catch {}
export let running = false;
export function setRunning(value) {
  running = value;
}
export function replaceState(value) {
  state = value;
}
let onSaveError = () => {};
export function setSaveErrorHandler(handler) {
  onSaveError = handler;
}
export function validProgress(x) {
  if (
    !x ||
    x.version !== 1 ||
    !Number.isInteger(x.current) ||
    x.current < 0 ||
    x.current >= missions.length ||
    !Object.hasOwn(langNames, x.language) ||
    !x.records ||
    typeof x.records !== "object" ||
    Array.isArray(x.records)
  )
    return false;
  for (const [id, r] of Object.entries(x.records)) {
    const m = missions.find((m) => m.id === id);
    if (
      !m ||
      !r ||
      !Number.isInteger(r.stage) ||
      r.stage < 0 ||
      r.stage > 4 ||
      !Number.isInteger(r.trace) ||
      r.trace < 0 ||
      r.trace >= m.trace.length ||
      typeof r.proposal !== "string" ||
      typeof r.defense !== "string" ||
      !r.drafts ||
      typeof r.drafts !== "object" ||
      !r.reports ||
      typeof r.reports !== "object" ||
      !Array.isArray(r.checks) ||
      r.checks.length !== 2 ||
      r.checks.some((c) => typeof c !== "boolean")
    )
      return false;
    if (
      r.prediction !== null &&
      (!Number.isInteger(r.prediction) ||
        r.prediction < 0 ||
        r.prediction >= m.quiz.choices.length)
    )
      return false;
    if (
      r.plan !== undefined &&
      (!Array.isArray(m.plans) ||
        !Number.isInteger(r.plan) ||
        r.plan < 0 ||
        r.plan >= m.plans.length)
    )
      return false;
    if (Object.values(r.drafts).some((code) => typeof code !== "string"))
      return false;
    for (const lang of Object.values(r.reports)) {
      if (!lang || typeof lang !== "object") return false;
      for (const report of Object.values(lang))
        if (
          !report ||
          !Array.isArray(report.results) ||
          report.results.some((t) => !t || typeof t.passed !== "boolean")
        )
          return false;
    }
  }
  return true;
}
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch (e) {
    onSaveError(
      "Browser storage is unavailable. Export progress to save your work.",
    );
  }
}
export function rec(m = missions[state.current]) {
  return (state.records[m.id] ??= {
    stage: 0,
    prediction: null,
    trace: 0,
    notes: "",
    defense: "",
    proposal: "",
    drafts: {},
    reports: {},
    checks: [false, false],
    complete: false,
    score: 0,
  });
}
export function codeOf(r = rec()) {
  return r.drafts[state.language] ?? starters[state.language];
}
export function checksum(s) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(s)) {
    h = Math.imul(h ^ b, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
export function reportFor(phase, r = rec()) {
  if (missions[state.current].mode === "design") {
    const a = r.reports.design?.[phase];
    return a && a.checksum === checksum("plan:" + r.plan) ? a : null;
  }
  const a = r.reports[state.language]?.[phase];
  return a && a.checksum === checksum(codeOf(r)) ? a : null;
}
export function allPass(report) {
  return (
    !!report &&
    Array.isArray(report.results) &&
    report.results.length > 0 &&
    report.results.every((x) => x.passed === true)
  );
}
export function fileName(m = missions[state.current]) {
  return "mission-" + m.id + "." + extensions[state.language];
}
export function command(phase) {
  const m = missions[state.current];
  return (
    "node scripts/check.mjs " +
    m.id +
    " " +
    state.language +
    " " +
    fileName(m) +
    " --phase " +
    phase +
    " --output report.json"
  );
}
export function doneCount() {
  return missions.filter((m) => state.records[m.id]?.complete).length;
}
export function unlocked(i) {
  return (
    i === 0 ||
    !!state.records[missions[i - 1].id]?.complete ||
    !!state.records[missions[i].id]?.complete ||
    !!state.records[missions[i].id]?.visited ||
    (missions[i].act >= 7 && missions[i].act !== missions[i - 1].act)
  );
}

export function equal(a, b) {
  if (typeof a !== typeof b) return false;
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a === "number") return Math.abs(a - b) < 1e-9;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (typeof a !== "object") return false;
  const ka = Object.keys(a).sort(),
    kb = Object.keys(b).sort();
  return (
    ka.length === kb.length &&
    ka.every((k, i) => k === kb[i] && equal(a[k], b[k]))
  );
}
