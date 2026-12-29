import { missions } from "./data/index.js";
import {
  state,
  rec,
  langNames,
  starters,
  stages,
  save,
  running,
  setRunning,
  replaceState,
  setSaveErrorHandler,
  validProgress,
  checksum,
  allPass,
  reportFor,
  codeOf,
  doneCount,
  unlocked,
  equal,
  fileName,
  command,
} from "./lib/state.js";
import { $, esc, J, notify, download } from "./lib/dom.js";
import { render, showModal, closeModal } from "./components/workspace.js";
import { bookConnections, designMentorPrompt } from "./components/book.js";
import { runWorker } from "./lib/runner.js";
export function openPreview(i) {
  let m = missions[i];
  showModal(
    '<div class="eyebrow">Curriculum preview</div><h2 style="margin:8px 0">' +
      m.id +
      " · " +
      esc(m.title) +
      "</h2><p>" +
      esc(m.topic) +
      " · " +
      m.minutes +
      " min core lesson</p><p>" +
      esc(m.story) +
      '</p><div class="rule">' +
      esc(m.invariant) +
      '</div><p class="muted">' +
      (unlocked(i)
        ? "This mission is available."
        : "Complete the previous mission to unlock this one.") +
      '</p><div class="actionrow"><button data-preview="-1" ' +
      (i === 0 ? "disabled" : "") +
      '>Previous</button><button data-preview="1" ' +
      (i === missions.length - 1 ? "disabled" : "") +
      '>Next topic</button><button id="closeModal" class="primary push">Close</button></div>',
  );
  document
    .querySelectorAll("[data-preview]")
    .forEach(
      (b) => (b.onclick = () => openPreview(i + Number(b.dataset.preview))),
    );
}
export function canStage(i, r) {
  if (i <= r.stage) return true;
  if (i === 1) return true;
  if (i === 2)
    return (
      r.prediction === missions[state.current].quiz.answer &&
      r.trace === missions[state.current].trace.length - 1
    );
  if (i === 3)
    return r.proposal.trim().length >= 8 && allPass(reportFor("normal", r));
  if (i === 4)
    return allPass(reportFor("normal", r)) && allPass(reportFor("incident", r));
  return false;
}
export function toStage(i) {
  let r = rec();
  if (running) return notify("Wait for the current test.");
  if (!canStage(i, r)) return notify("Complete the current step first.");
  r.stage = i;
  save();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  $("title")?.focus({ preventScroll: true });
}
export function stageComplete(i, m, r) {
  return i === 0
    ? r.stage > 0 || r.complete
    : i === 1
      ? r.prediction === m.quiz.answer && r.trace === m.trace.length - 1
      : i === 2
        ? allPass(reportFor("normal", r))
        : i === 3
          ? allPass(reportFor("incident", r))
          : r.complete;
}
export function side(m, r) {
  return (
    '<aside class="panel side"><div class="block"><div class="eyebrow">Your objective</div><h3 style="margin:9px 0">Keep this rule true</h3><div class="architecture">' +
    esc(m.invariant) +
    '</div></div><div class="block"><div class="eyebrow">New terms</div><div class="terms" style="margin-top:10px">' +
    m.terms.map((x) => '<span class="term">' + esc(x) + "</span>").join("") +
    '</div></div><div class="block"><div class="eyebrow">Mission checklist</div>' +
    stages
      .map(
        (s, i) =>
          '<div style="display:flex;gap:8px;align-items:center;margin:9px 0"><span class="' +
          (stageComplete(i, m, r) ? "ok" : "muted") +
          '">' +
          (stageComplete(i, m, r) ? "✓" : "○") +
          "</span><span>" +
          s +
          "</span></div>",
      )
      .join("") +
    '</div><div class="block"><h3>Go deeper</h3><p class="extension">' +
    esc(m.extension) +
    "</p>" +
    (m.source
      ? '<a href="' +
        esc(m.source) +
        '" target="_blank" rel="noreferrer">Read reference ↗</a>'
      : bookConnections(m)) +
    "</div></aside>"
  );
}
export function testMarkup(report, phase) {
  if (!report)
    return (
      '<p class="empty">No ' +
      (phase === "normal" ? "normal" : "incident") +
      " test report for this code yet.</p>"
    );
  return (
    '<div class="testsummary"><b>' +
    report.results.filter((x) => x.passed).length +
    " / " +
    report.results.length +
    ' passed</b><span class="tag ' +
    (allPass(report) ? "ok" : "danger") +
    '">' +
    (allPass(report) ? "PASS" : "RETRY") +
    "</span></div>" +
    report.results
      .map(
        (x) =>
          '<div class="result"><div class="result-title"><span>' +
          esc(x.name) +
          '</span><span class="tag ' +
          (x.passed ? "ok" : "danger") +
          '">' +
          (x.passed ? "PASS" : "FAIL") +
          " · " +
          esc(x.ms) +
          " ms</span></div>" +
          (x.error
            ? '<div class="danger muted" style="margin-top:6px">' +
              esc(x.error) +
              "</div>"
            : "") +
          '<details><summary>Test details</summary><div class="eyebrow">Input</div><pre>' +
          J(x.input) +
          '</pre><div class="eyebrow">Expected</div><pre>' +
          J(x.expected) +
          '</pre><div class="eyebrow">Your output</div><pre>' +
          J(x.actual) +
          "</pre></details></div>",
      )
      .join("")
  );
}
export function scores(r) {
  let n = reportFor("normal", r),
    b = reportFor("incident", r);
  const t = (x) =>
    x ? x.results.filter((t) => t.passed).length / x.results.length : 0;
  return [
    Math.round(t(n) * 40),
    Math.round(t(b) * 40),
    r.checks[0] ? 10 : 0,
    r.checks[1] ? 10 : 0,
  ];
}
export function defend(m, r) {
  let s = scores(r),
    sum = s.reduce((a, b) => a + b, 0);
  return (
    '<section class="panel"><div class="eyebrow">05 · Defend</div><h2>Explain your engineering decisions</h2><div class="rule"><div class="eyebrow">Architecture challenge</div>' +
    esc(m.defense) +
    '</div><label for="defense" class="label">Your reasoning</label><textarea class="notearea" id="defense" placeholder="My approach... The rule stays true because... The trade-off is... In production I would test...">' +
    esc(r.defense) +
    '</textarea><label class="checkrow"><input type="checkbox" id="c0" ' +
    (r.checks[0] ? "checked" : "") +
    '> I considered time, memory and the likely bottleneck. I can explain the performance cost.</label><label class="checkrow"><input type="checkbox" id="c1" ' +
    (r.checks[1] ? "checked" : "") +
    '> I used the simplest design that satisfies the rule. I can explain why.</label><div class="scorecard">' +
    [
      "Correctness",
      "Reliability",
      "Performance reflection",
      "Simplicity reflection",
    ]
      .map(
        (t, i) =>
          '<div class="metric"><b id="score' +
          i +
          '">' +
          s[i] +
          " / " +
          (i < 2 ? 40 : 10) +
          "</b><span>" +
          t +
          "</span></div>",
      )
      .join("") +
    '</div><div class="muted">Scenario checks score correctness and reliability against the stated model. The last two scores are your self-review, not measured performance scores.</div><div class="actionrow"><button id="mentor" class="quiet">Copy mentor review request</button><span class="scoretotal push" id="sum">' +
    sum +
    ' XP</span></div><p class="muted" style="margin-top:12px">Paste the mentor request into ChatGPT for an independent design review and harder tests. The game does not send your code anywhere.</p><p class="muted">To finish, pass both test sets, write your proposal and reasoning, and complete both self-review checks.</p><div class="actionrow"><button class="primary" id="finish" ' +
    (!canFinish(r) ? "disabled" : "") +
    ">" +
    (r.complete ? "Save review →" : "Complete mission →") +
    "</button></div></section>"
  );
}
export function canFinish(r) {
  return (
    allPass(reportFor("normal", r)) &&
    allPass(reportFor("incident", r)) &&
    r.proposal.trim().length >= 8 &&
    r.defense.trim().length >= 12 &&
    r.checks.every(Boolean)
  );
}
function updateDefend() {
  let r = rec(),
    s = scores(r);
  s.forEach(
    (x, i) => ($("score" + i).textContent = x + " / " + (i < 2 ? 40 : 10)),
  );
  $("sum").textContent = s.reduce((a, b) => a + b, 0) + " XP";
  $("finish").disabled = !canFinish(r);
}
export function bindCore(m, r, stage) {
  document
    .querySelectorAll("[data-stage]")
    .forEach((b) => (b.onclick = () => toStage(+b.dataset.stage)));
  if ($("next")) $("next").onclick = () => toStage(stage + 1);
  if (stage === 1) {
    document.querySelectorAll("[data-choice]").forEach(
      (b) =>
        (b.onclick = () => {
          r.prediction = +b.dataset.choice;
          if (r.prediction !== m.quiz.answer) r.trace = 0;
          save();
          render();
          document
            .querySelector('[data-choice="' + r.prediction + '"]')
            ?.focus({ preventScroll: true });
        }),
    );
    $("backTrace").onclick = () => {
      r.trace = Math.max(0, r.trace - 1);
      save();
      render();
    };
    $("stepTrace").onclick = () => {
      r.trace = Math.min(m.trace.length - 1, r.trace + 1);
      save();
      render();
    };
  }
  if (stage === 2 || stage === 3) {
    let phase = stage === 2 ? "normal" : "incident";
    if ($("proposal")) {
      $("proposal").oninput = (e) => {
        r.proposal = e.target.value;
        save();
        $("next").disabled =
          !allPass(reportFor("normal", r)) || r.proposal.trim().length < 8;
        let b = document.querySelector('[data-stage="3"]');
        if (b) b.disabled = !canStage(3, r);
      };
      $("proposalReview").onclick = () => {
        if (r.proposal.trim().length < 8)
          return notify("Write your proposal first.");
        copy(
          "Act as my principal engineer. Review my architecture proposal for Mission " +
            m.id +
            ": " +
            m.title +
            "\nProblem: " +
            m.story +
            "\nContract: " +
            m.contract +
            "\nInvariant: " +
            m.invariant +
            "\nMy approach: " +
            r.proposal +
            "\nTeach in ELI15 and simplified technical English. Challenge my biggest assumption. Ask one question and suggest one test. Do not give me the solution.",
        );
      };
    }
    $("code").oninput = (e) => {
      r.drafts[state.language] = e.target.value;
      save();
      $("testResults").innerHTML = testMarkup(reportFor(phase, r), phase);
      $("next").disabled = true;
    };
    $("code").onkeydown = (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const t = e.target;
        let start = t.selectionStart;
        t.setRangeText("  ", start, t.selectionEnd, "end");
        t.dispatchEvent(new Event("input"));
      }
    };
    $("language").onchange = (e) => {
      if (running) return;
      state.language = e.target.value;
      r.stage = 2;
      save();
      render();
    };
    $("resetCode").onclick = () =>
      showModal(
        '<h2>Reset this code draft?</h2><p>Your progress in other languages stays saved.</p><div class="actionrow"><button id="closeModal">Cancel</button><button class="primary" id="confirmReset">Reset draft</button></div>',
      ) ||
      ($("confirmReset").onclick = () => {
        r.drafts[state.language] = starters[state.language];
        save();
        closeModal();
        render();
      });
    $("downloadCode").onclick = () => download(fileName(m), codeOf(r));
    if ($("copyCommand")) $("copyCommand").onclick = () => copy(command(phase));
    if ($("importResult"))
      $("importResult").onclick = () => $("importReport").click();
    if ($("runTests")) $("runTests").onclick = () => runTests(m, r, phase);
    if ($("normalAgain")) $("normalAgain").onclick = () => toStage(2);
  }
  if (stage === 4) {
    $("defense").oninput = (e) => {
      r.defense = e.target.value;
      save();
      updateDefend();
    };
    [0, 1].forEach(
      (i) =>
        ($("c" + i).onchange = (e) => {
          r.checks[i] = e.target.checked;
          save();
          updateDefend();
        }),
    );
    $("mentor").onclick = () => copy(mentorPrompt(m, r));
    $("finish").onclick = () => finish(m, r);
  }
}
export function copy(t) {
  if (navigator.clipboard?.writeText)
    navigator.clipboard
      .writeText(t)
      .then(() => notify("Copied."))
      .catch(() => copyFallback(t));
  else copyFallback(t);
}
function copyFallback(t) {
  let a = document.createElement("textarea");
  a.value = t;
  document.body.append(a);
  a.select();
  try {
    document.execCommand("copy");
    notify("Copied.");
  } catch {
    download("mentor-request.txt", t);
  }
  a.remove();
}
export function mentorPrompt(m, r) {
  if (m.mode === "design") return designMentorPrompt(m, r);
  return (
    "Act as my principal software engineer, system design mentor and incident commander. Teach in ELI15 and simplified technical English. Do not reveal a complete solution unless I request it. Review my mission " +
    m.id +
    ": " +
    m.title +
    "\nProblem: " +
    m.story +
    "\nContract: " +
    m.contract +
    "\nInvariant: " +
    m.invariant +
    "\nMy approach: " +
    r.proposal +
    "\nCode (" +
    langNames[state.language] +
    "):\n" +
    codeOf(r) +
    "\nTest evidence:\n" +
    JSON.stringify(r.reports[state.language] || {}, null, 2) +
    "\nMy defence: " +
    r.defense +
    "\nChallenge: " +
    m.defense +
    "\nPlease review decisions, identify the highest-impact weakness, give me one additional adversarial test, then ask me to defend one trade-off. Score correctness, performance, reliability and simplicity separately. Keep the next action small. For deeper practice, guide me through: " +
    m.extension
  );
}
export function finish(m, r) {
  if (!canFinish(r)) return;
  let already = r.complete;
  r.complete = true;
  r.score = scores(r).reduce((a, b) => a + b, 0);
  save();
  render();
  showModal(
    '<div class="eyebrow">✓ Mission complete</div><h2 style="margin:10px 0">' +
      esc(m.title) +
      '</h2><div class="scoretotal">' +
      r.score +
      " XP</div><p>" +
      doneCount() +
      " of " +
      missions.length +
      " missions complete. " +
      (state.current < missions.length - 1
        ? "The next mission is unlocked."
        : "You completed the entire campaign.") +
      '</p><div class="actionrow"><button id="closeModal">Stay here</button>' +
      (state.current < missions.length - 1
        ? '<button id="nextMission" class="primary push">Next mission →</button>'
        : "") +
      "</div>",
  );
  if ($("nextMission"))
    $("nextMission").onclick = () => {
      closeModal();
      state.current++;
      save();
      render();
      window.scrollTo(0, 0);
    };
}
export async function runTests(m, r, phase) {
  if (running) return;
  let code = codeOf(r);
  setRunning(true);
  const b = $("runTests");
  if (b) {
    b.disabled = true;
    b.textContent = "Running…";
  }
  $("code").readOnly = true;
  $("language").disabled = true;
  if ($("showSample")) $("showSample").disabled = true;
  const results = [];
  try {
    for (const t of phase === "normal" ? m.tests : m.incidents) {
      let out = await runWorker(code, t.input);
      let passed = !out.error && equal(out.actual, t.expected);
      results.push({
        name: t.name,
        input: t.input,
        expected: t.expected,
        actual: out.actual,
        error: out.error || (!passed ? "Output differs from expected." : null),
        ms: out.ms,
        passed,
      });
    }
    r.reports[state.language] ??= {};
    r.reports[state.language][phase] = {
      schema: 1,
      mission: m.id,
      language: state.language,
      phase,
      checksum: checksum(code),
      results,
    };
    save();
  } finally {
    setRunning(false);
    render();
    notify(
      allPass(reportFor(phase, r))
        ? "All tests passed."
        : "Tests complete. Inspect the failing cases.",
    );
  }
}
export function initCore() {
  setSaveErrorHandler(notify);
  $("importReport").onchange = async (e) => {
    let f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      let rp = JSON.parse(await f.text()),
        m = missions[state.current],
        r = rec(),
        phase = r.stage === 3 ? "incident" : "normal",
        cases = phase === "normal" ? m.tests : m.incidents;
      if (
        rp.schema !== 1 ||
        rp.mission !== m.id ||
        rp.language !== state.language ||
        rp.phase !== phase ||
        rp.checksum !== checksum(codeOf(r)) ||
        !Array.isArray(rp.results) ||
        rp.results.length !== cases.length ||
        rp.results.some(
          (t, i) =>
            t.name !== cases[i].name ||
            !equal(t.input, cases[i].input) ||
            !equal(t.expected, cases[i].expected) ||
            typeof t.passed !== "boolean" ||
            (t.passed && !equal(t.actual, cases[i].expected)),
        )
      )
        throw Error(
          "Report does not match this mission, code, language, or test phase.",
        );
      r.reports[state.language] ??= {};
      r.reports[state.language][phase] = rp;
      save();
      render();
      notify(
        allPass(rp)
          ? "All tests passed."
          : "Report loaded. Review failed tests.",
      );
    } catch (err) {
      notify("Cannot import: " + err.message);
    }
  };
  $("focusBtn").onclick = () => {
    state.focus = !state.focus;
    save();
    render();
  };
  $("mapBtn").onclick = () => $("nav").classList.toggle("open");
  $("settingsBtn").onclick = () => {
    if (running) return notify("Wait for the test run.");
    showModal(
      '<div class="eyebrow">Your progress</div><h2 style="margin:10px 0">' +
        doneCount() +
        " / " +
        missions.length +
        ' complete</h2><p>Save a backup or move your progress to another device.</p><div class="actionrow"><button id="exportProgress">Export JSON</button><button id="loadProgress">Import JSON</button><button id="closeModal" class="primary push">Close</button></div>',
    );
    $("exportProgress").onclick = () =>
      download(
        "faultline-progress.json",
        JSON.stringify(state, null, 2),
        "application/json",
      );
    $("loadProgress").onclick = () => $("importProgress").click();
  };
  $("importProgress").onchange = async (e) => {
    let f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      let x = JSON.parse(await f.text());
      if (!validProgress(x)) throw Error("Invalid progress file");
      for (let [id, r] of Object.entries(x.records)) {
        if (
          !missions.some((m) => m.id === id) ||
          !r ||
          !Number.isInteger(r.stage) ||
          r.stage < 0 ||
          r.stage > 4 ||
          !r.drafts ||
          !r.reports ||
          !Array.isArray(r.checks) ||
          r.checks.length !== 2 ||
          typeof r.proposal !== "string" ||
          typeof r.defense !== "string" ||
          !Number.isInteger(r.trace) ||
          r.trace < 0 ||
          r.trace >= missions.find((m) => m.id === id).trace.length
        )
          throw Error("Invalid mission record");
      }
      showModal(
        '<h2>Replace current progress?</h2><p>Your current browser progress will be replaced by this backup.</p><div class="actionrow"><button id="closeModal">Cancel</button><button class="primary" id="confirmImport">Replace progress</button></div>',
      );
      $("confirmImport").onclick = () => {
        replaceState(x);
        save();
        closeModal();
        render();
        notify("Progress imported.");
      };
    } catch (err) {
      notify("Cannot import: " + err.message);
    }
  };
  $("modal").onclick = (e) => {
    if (e.target === $("modal")) closeModal();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}
