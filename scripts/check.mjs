#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { checksum, equal } from "../src/lib/state.js";
import missions from "../src/data/missions.json" with { type: "json" };

const HELP =
  "Usage: node scripts/check.mjs <mission> <javascript|php|python|go> <solution-file> --phase <normal|incident> --output <report.json>";
const langs = {
  javascript: ["node", "js"],
  php: ["php", "php"],
  python: ["python3", "py"],
  go: ["go", "go"],
};
export function run(mission, language, code, phase) {
  if (!langs[language]) throw new Error("Unknown language");
  if (mission.mode === "design")
    throw new Error("This mission uses the design checks inside Faultline.");
  if (!["normal", "incident"].includes(phase)) throw new Error("Unknown phase");
  const [exe, ext] = langs[language],
    dir = mkdtempSync(join(tmpdir(), "faultline-"));
  const sol = join(dir, "solution." + ext);
  const cases = phase === "normal" ? mission.tests : mission.incidents;
  const report = {
    schema: 1,
    mission: mission.id,
    language,
    phase,
    checksum: checksum(code),
    results: [],
  };
  try {
    writeFileSync(sol, code);
    let cmd, args;
    if (language === "javascript") {
      const harness = join(dir, "main.cjs");
      writeFileSync(
        harness,
        code +
          '\nconst __data=JSON.parse(require("node:fs").readFileSync(0,"utf8")); Promise.resolve(solve(__data)).then(v=>process.stdout.write(JSON.stringify(v===undefined?null:v))).catch(e=>{console.error(e);process.exitCode=1;});',
      );
      cmd = exe;
      args = [harness];
    } else if (language === "python") {
      const harness = join(dir, "main.py");
      writeFileSync(
        harness,
        "import json,sys\nfrom solution import solve\nprint(json.dumps(solve(json.load(sys.stdin)),allow_nan=False))\n",
      );
      cmd = exe;
      args = [harness];
    } else if (language === "php") {
      const harness = join(dir, "main.php");
      writeFileSync(
        harness,
        '<?php\nrequire __DIR__ . "/solution.php";\n$data=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);\necho json_encode(solve($data),JSON_THROW_ON_ERROR);\n',
      );
      cmd = exe;
      args = [harness];
    } else {
      const harness = join(dir, "main.go"),
        binary = join(dir, "run");
      writeFileSync(
        harness,
        'package main\nimport ("encoding/json"; "os")\nfunc main(){var data map[string]any; if err:=json.NewDecoder(os.Stdin).Decode(&data);err!=nil{panic(err)}; if err:=json.NewEncoder(os.Stdout).Encode(solve(data));err!=nil{panic(err)}}\n',
      );
      const build = spawnSync(exe, ["build", "-o", binary, harness, sol], {
        cwd: dir,
        encoding: "utf8",
        timeout: 90000,
        maxBuffer: 1024 * 1024,
      });
      if (build.error || build.status !== 0)
        throw new Error(
          build.error?.message || build.stderr || "Go compilation failed.",
        );
      cmd = binary;
      args = [];
    }
    for (const test of cases) {
      const start = performance.now();
      const result = spawnSync(cmd, args, {
        cwd: dir,
        input: JSON.stringify(test.input),
        encoding: "utf8",
        timeout: 5000,
        maxBuffer: 1024 * 1024,
      });
      let actual = null,
        error = null;
      if (result.error)
        error =
          result.error.code === "ETIMEDOUT"
            ? "Time limit: 5 seconds."
            : result.error.message;
      else if (result.status !== 0)
        error = (
          result.stderr ||
          result.stdout ||
          "Exit code " + result.status
        ).slice(0, 1200);
      else {
        try {
          actual = JSON.parse(result.stdout);
        } catch {
          error = "Return exactly one JSON value.";
        }
      }
      const passed = !error && equal(actual, test.expected);
      report.results.push({
        name: test.name,
        input: test.input,
        expected: test.expected,
        actual,
        passed,
        error: error || (!passed ? "Output differs from expected." : null),
        ms: Math.round((performance.now() - start) * 100) / 100,
      });
    }
    return report;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
function main() {
  const [id, language, file, ...options] = process.argv.slice(2);
  if (!id || !language || !file || !langs[language]) throw new Error(HELP);
  let phase = "normal",
    output = "report.json";
  for (let i = 0; i < options.length; i += 2) {
    if (options[i] === "--phase") phase = options[i + 1];
    else if (options[i] === "--output") output = options[i + 1];
    else throw new Error(HELP);
  }
  const mission = missions.find((m) => m.id === id.padStart(2, "0"));
  if (!mission) throw new Error("Unknown mission " + id);
  const code = readFileSync(file, "utf8");
  if (Buffer.byteLength(code) > 100000)
    throw new Error("Maximum code size: 100 KB");
  const report = run(mission, language, code, phase);
  writeFileSync(output, JSON.stringify(report, null, 2));
  report.results.forEach((r) =>
    console.log(r.passed ? "PASS" : "FAIL", r.name, r.error ?? ""),
  );
  console.log(resolve(output));
  process.exitCode = report.results.every((r) => r.passed) ? 0 : 1;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
