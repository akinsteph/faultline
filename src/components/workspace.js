import { missions, chapters, scenes, sourceByRef } from "../data/index.js";
import {
  state,
  rec,
  stages,
  running,
  langNames,
  save,
  doneCount,
  unlocked,
  reportFor,
  allPass,
  codeOf,
  command,
  fileName,
} from "../lib/state.js";
import { $, esc, J, notify, download } from "../lib/dom.js";
import {
  openPreview,
  canStage,
  toStage,
  stageComplete,
  side,
  defend,
  testMarkup,
  bindCore,
  copy,
} from "../app.js";
import {
  showBookMap,
  bookConnections,
  conceptDeck,
  designEditor,
  bindDesign,
} from "./book.js";
import { systemLab, mountSimulation, disposeSimulation } from "./simulation.js";
import { bench, benchOutput, experiments, benchValues } from "./experiments.js";
import { sampleFor } from "../data/samples/index.js";
import { walkthroughFor } from "../data/samples/walkthrough.js";
export const openedChapters = new Set([missions[state.current].act]);
let filter = "",
  modalReturn = null;
export function clearFilter() {
  filter = "";
}
const chapterLabels = chapters;
function renderNav() {
  const n = doneCount(),
    xp = missions.reduce(
      (s, m) =>
        s +
        (state.records[m.id]?.complete ? state.records[m.id].score || 0 : 0),
      0,
    );
  $("xp").textContent = xp + " XP";
  $("headCount").textContent = n + " / " + missions.length;
  $("headBar").style.width = (100 * n) / missions.length + "%";
  const query = filter.trim().toLowerCase();
  const content = chapterLabels
    .map((c, i) => {
      const all = missions.filter((m) => m.act === i),
        list = all.filter(
          (m) =>
            !query ||
            [
              m.title,
              m.topic,
              c,
              ...m.terms,
              ...(m.book_refs || []).map((ref) => sourceByRef[ref]?.book || ""),
            ]
              .join(" ")
              .toLowerCase()
              .includes(query),
        );
      if (!list.length) return "";
      const open =
        query || openedChapters.has(i) || i === missions[state.current].act;
      return (
        '<section class="chapter"><button class="chapter-toggle" data-chapter="' +
        i +
        '" aria-expanded="' +
        !!open +
        '"><span class="chev">▶</span><span>' +
        esc(c) +
        '</span><span class="count">' +
        all.filter((m) => state.records[m.id]?.complete).length +
        "/" +
        all.length +
        "</span></button>" +
        (open
          ? '<div class="missionlist">' +
            list
              .map((m) => {
                const k = Number(m.id) - 1,
                  d = state.records[m.id]?.complete,
                  u = unlocked(k);
                return (
                  '<button class="mission-link ' +
                  (k === state.current ? "current " : "") +
                  (d ? "done " : "") +
                  (!u ? "locked" : "") +
                  '" data-mission="' +
                  k +
                  '" ' +
                  (k === state.current ? 'aria-current="page"' : "") +
                  '><span class="num">' +
                  m.id +
                  "</span><span>" +
                  esc(m.title) +
                  '</span><span class="status" aria-label="' +
                  (d
                    ? "Complete"
                    : u
                      ? "Available"
                      : "Locked; preview available") +
                  '">' +
                  (d ? "✓" : u ? "›" : "○") +
                  "</span></button>"
                );
              })
              .join("") +
            "</div>"
          : "") +
        "</section>"
      );
    })
    .join("");
  $("nav").innerHTML =
    '<div class="navtop"><h2>Course <span>' +
    missions.length +
    ' missions</span></h2><input id="navfilter" class="navfilter" type="search" placeholder="Find a mission" aria-label="Find a mission" value="' +
    esc(filter) +
    '"><button class="small book-map-top" id="bookMap">Book map · 87 chapters</button></div><div id="navchapters">' +
    (content ||
      '<p class="muted" style="padding:8px">No matches. Try another term.</p>') +
    '</div><div class="nav-foot"><button class="quiet small" id="previewAll">Browse course overview</button></div>';
  $("navfilter").oninput = (e) => {
    const pos = e.target.selectionStart;
    filter = e.target.value;
    renderNav();
    $("navfilter").focus();
    if (pos != null)
      try {
        $("navfilter").setSelectionRange(pos, pos);
      } catch {}
  };
  document.querySelectorAll("[data-chapter]").forEach(
    (b) =>
      (b.onclick = () => {
        let i = +b.dataset.chapter;
        if (i === missions[state.current].act) {
          notify("The active chapter stays open.");
          return;
        }
        openedChapters.has(i)
          ? openedChapters.delete(i)
          : openedChapters.add(i);
        renderNav();
      }),
  );
  document.querySelectorAll("[data-mission]").forEach(
    (b) =>
      (b.onclick = () => {
        if (running) return notify("Wait for the test run.");
        const i = +b.dataset.mission;
        if (!unlocked(i)) return openPreview(i);
        state.current = i;
        openedChapters.add(missions[i].act);
        filter = "";
        save();
        render();
        $("nav").classList.remove("open");
        window.scrollTo(0, 0);
        $("title").focus({ preventScroll: true });
      }),
  );
  $("previewAll").onclick = () => showCourse();
  $("bookMap").onclick = showBookMap;
}
function showCourse() {
  showModal(
    '<h2>Your learning path</h2><p>Start with the foundation missions. Each completed mission unlocks the next. The book map also lets you jump to a chapter if you already know the prerequisites.</p><div style="margin-top:18px">' +
      chapterLabels
        .map(
          (c, i) =>
            '<div class="block"><h3>' +
            esc(c) +
            "</h3>" +
            missions
              .filter((m) => m.act === i)
              .map(
                (m) =>
                  '<button class="mission-link" data-overview="' +
                  (Number(m.id) - 1) +
                  '"><span class="num">' +
                  m.id +
                  "</span><span>" +
                  esc(m.title) +
                  "</span><span>›</span></button>",
              )
              .join("") +
            "</div>",
        )
        .join("") +
      '</div><div class="actionrow"><button class="primary" id="closeModal">Close</button></div>',
  );
  document
    .querySelectorAll("[data-overview]")
    .forEach((b) => (b.onclick = () => openPreview(+b.dataset.overview)));
}
export function showModal(html) {
  modalReturn = document.activeElement;
  $("modal").innerHTML =
    '<section class="modal" role="dialog" aria-modal="true" aria-label="Faultline dialog" tabindex="-1">' +
    html +
    "</section>";
  $("modal").classList.remove("hidden");
  document.body.style.overflow = "hidden";
  let b = $("closeModal");
  if (b) b.onclick = closeModal;
  $("modal").querySelector(".modal").focus();
}
export function closeModal() {
  $("modal").classList.add("hidden");
  document.body.style.overflow = "";
  if (modalReturn?.isConnected) modalReturn.focus();
}
function learn(m, r) {
  return (
    "<div>" +
    systemLab(m, r, 0) +
    '</div><section class="panel clear learn-rail"><h2>Understand the system</h2><div>' +
    m.learn
      .map(
        (x, i) =>
          '<div class="micro"><span class="n">' +
          (i + 1) +
          "</span><p>" +
          esc(x) +
          "</p></div>",
      )
      .join("") +
    '</div><div class="rule"><div class="eyebrow">The rule your system must keep</div>' +
    esc(m.invariant) +
    '</div><button class="primary" id="next">Make your prediction →</button><details><summary>Deeper engineering detail</summary><p>' +
    esc(m.deep) +
    '</p></details><div class="terms">' +
    m.terms.map((x) => '<span class="term">' + esc(x) + "</span>").join("") +
    "</div>" +
    conceptDeck(m) +
    bookConnections(m) +
    "</section>"
  );
}
function predict(m, r) {
  const valid = r.prediction === m.quiz.answer,
    end = r.trace === m.trace.length - 1;
  return (
    "<div>" +
    systemLab(m, r, 1) +
    (valid && end ? bench(m) : "") +
    '</div><section class="panel clear learn-rail"><h2>Predict what happens</h2><p class="question">' +
    esc(m.quiz.question) +
    "</p>" +
    m.quiz.choices
      .map(
        (x, i) =>
          '<button class="choice ' +
          (r.prediction === i ? (valid ? "correct" : "incorrect") : "") +
          '" data-choice="' +
          i +
          '" aria-pressed="' +
          (r.prediction === i) +
          '"><span class="letter">' +
          String.fromCharCode(65 + i) +
          "</span><span>" +
          esc(x) +
          "</span></button>",
      )
      .join("") +
    (r.prediction === null
      ? '<p class="muted" style="margin-top:13px">Choose your prediction to activate the simulation.</p>'
      : '<div class="feedback ' +
        (valid ? "" : "bad") +
        '" role="status">' +
        (valid
          ? end
            ? "You reached the final state. " + esc(scenes[m.id].outcome)
            : "Correct. Advance the simulation to see how the state changes."
          : "Not quite. Compare your answer with the rule below and try again.") +
        "</div>") +
    '<div class="rule"><div class="eyebrow">Invariant</div>' +
    esc(m.invariant) +
    '</div><button class="primary" id="next" ' +
    (!valid || !end ? "disabled" : "") +
    ">" +
    (m.mode === "design"
      ? "Open the design workspace →"
      : "Open the coding workspace →") +
    "</button></section>"
  );
}
function sampleButton(m) {
  if (m.mode === "design" || !sampleFor(m.id, state.language)) return "";
  return (
    '<button class="small quiet" id="showSample" ' +
    (running ? "disabled" : "") +
    ">View sample answer</button>"
  );
}

function openSample(m) {
  if (running) return notify("Wait for the test run.");
  const selectedLanguage = state.language;
  const sample = sampleFor(m.id, selectedLanguage);
  if (!sample) return;
  const language = langNames[selectedLanguage];
  const filename = "sample-" + fileName(m);
  showModal(
    "<h2>Sample answer · " +
      esc(language) +
      "</h2>" +
      '<p class="muted">Mission ' +
      esc(m.id) +
      ": " +
      esc(m.title) +
      ". Your draft stays unchanged.</p>" +
      '<div class="rule"><h3>Why this works</h3><p>' +
      esc(sample.explanation) +
      "</p></div>" +
      '<div class="sample-toolbar"><div class="sample-modes" role="group" aria-label="Sample view">' +
      '<button id="sampleExplainMode" class="small primary" aria-pressed="true" aria-controls="sampleWalkthrough">Line by line</button>' +
      '<button id="sampleCodeMode" class="small" aria-pressed="false" aria-controls="sampleCodeOnly">Code only</button></div>' +
      '<div class="sample-actions"><button id="copySample" class="small quiet">Copy code</button>' +
      '<button id="downloadSample" class="small quiet">Download</button>' +
      '<button id="closeModal" class="small">Close</button></div></div>' +
      '<div id="sampleWalkthrough" class="sample-walkthrough" tabindex="0" aria-label="Line-by-line explanation" aria-busy="true"><p role="status" class="muted">Loading line-by-line explanation…</p></div>' +
      '<pre id="sampleCodeOnly" class="sample-code hidden" tabindex="0" aria-label="' +
      esc(language) +
      ' sample code">' +
      esc(sample.code) +
      "</pre>" +
      '<p class="muted sample-footer">This solves the exercise model, not a production system. Copy or download the code to test it. You still need to explain your design.</p>',
  );
  const modal = $("modal").querySelector(".modal");
  modal.classList.add("sample-modal");
  const walkthrough = $("sampleWalkthrough");
  const codeOnly = $("sampleCodeOnly");
  const explainButton = $("sampleExplainMode");
  const codeButton = $("sampleCodeMode");
  function setMode(explain) {
    walkthrough.classList.toggle("hidden", !explain);
    codeOnly.classList.toggle("hidden", explain);
    explainButton.classList.toggle("primary", explain);
    codeButton.classList.toggle("primary", !explain);
    explainButton.setAttribute("aria-pressed", String(explain));
    codeButton.setAttribute("aria-pressed", String(!explain));
  }
  explainButton.onclick = () => setMode(true);
  codeButton.onclick = () => setMode(false);
  $("copySample").onclick = () => copy(sample.code);
  $("downloadSample").onclick = () => download(filename, sample.code);
  walkthroughFor(m.id, selectedLanguage)
    .then((lines) => {
      if (!walkthrough.isConnected) return;
      if (!lines?.length) throw new Error("No walkthrough.");
      walkthrough.innerHTML =
        '<div class="sample-walkthrough-head"><span>Code</span><span>Why this line is needed</span></div>' +
        '<ol class="sample-line-list">' +
        lines
          .map(
            ({ line, source, note }) =>
              '<li class="sample-line" value="' +
              esc(line) +
              '">' +
              '<div class="sample-line-code"><span class="sample-line-number" aria-label="Line ' +
              esc(line) +
              '">' +
              esc(line) +
              "</span>" +
              "<code>" +
              esc(source) +
              "</code></div><p>" +
              esc(note) +
              "</p></li>",
          )
          .join("") +
        "</ol>";
    })
    .catch(() => {
      if (walkthrough.isConnected)
        walkthrough.innerHTML =
          '<p class="muted" role="status">The explanation could not load. Close and reopen to try again, or select Code only.</p>';
    })
    .finally(() => {
      if (walkthrough.isConnected)
        walkthrough.setAttribute("aria-busy", "false");
    });
}

function editor(m, r, phase) {
  if (m.mode === "design") return designEditor(m, r, phase);
  let normal = phase === "normal",
    report = reportFor(phase, r);
  const spec =
    '<section class="panel clear"><h2>' +
    (normal ? "Mission brief" : "Incident report") +
    "</h2><p>" +
    esc(
      normal
        ? m.contract
        : "The normal workload passed. The next tests introduce abnormal inputs and failures. Keep your invariant true.",
    ) +
    '</p><div class="rule"><div class="eyebrow">Success criterion</div>' +
    esc(m.invariant) +
    "</div>" +
    (normal
      ? '<label class="label" for="proposal">Your architecture proposal</label><textarea class="notearea" id="proposal" placeholder="What state will you store? Which rule must hold?">' +
        esc(r.proposal) +
        '</textarea><div class="actionrow"><button class="quiet small" id="proposalReview">Copy proposal review request</button></div><p class="muted" style="margin-top:10px">Write at least one sentence before you move to incident tests.</p><details><summary>Example input and expected result</summary><div class="label">Input</div><pre>' +
        J(m.tests[0].input) +
        '</pre><div class="label">Expected output</div><pre>' +
        J(m.tests[0].expected) +
        "</pre></details>"
      : '<div class="incident-note"><strong>Incident unlocked</strong><br>Two unseen cases are ready. Run them first, then read the evidence and change your code if needed.</div><p class="muted">Your normal test results will be invalidated if you edit the code. Rerun normal tests before you defend your work.</p>') +
    "<details><summary>Request a hint</summary><p>" +
    esc(m.hint) +
    "</p></details><details><summary>Real-system extension</summary><p>" +
    esc(m.extension) +
    "</p>" +
    (m.source
      ? '<a href="' +
        esc(m.source) +
        '" target="_blank" rel="noreferrer">Read the reference</a>'
      : "") +
    "</details>" +
    bookConnections(m) +
    "</section>";
  const runtime =
    state.language === "javascript"
      ? ""
      : '<div class="rule"><div class="eyebrow">Run ' +
        langNames[state.language] +
        " locally</div><p>Download your code to the repository folder with scripts/check.mjs. Run this command, then import report.json.</p><pre>" +
        esc(command(phase)) +
        '</pre><button class="small" id="copyCommand">Copy command</button></div>';
  const code =
    '<section class="panel editor-panel"><div class="code-wrap"><div class="code-header"><span>' +
    esc(fileName(m)) +
    '</span><select id="language" aria-label="Coding language">' +
    Object.entries(langNames)
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (k === state.language ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    '</select></div><textarea id="code" class="editor" aria-label="Code editor" spellcheck="false" autocapitalize="off" autocomplete="off">' +
    esc(codeOf(r)) +
    '</textarea></div><div class="editor-actions"><button class="small quiet" id="resetCode">Reset draft</button><button class="small quiet" id="downloadCode">Download code</button>' +
    sampleButton(m) +
    (state.language === "javascript"
      ? '<button class="primary push" id="runTests" ' +
        (running ? "disabled" : "") +
        ">" +
        (running
          ? "Running…"
          : "Run " + (normal ? "normal" : "incident") + " tests") +
        " ▶</button>"
      : '<button class="primary push" id="importResult">Import test report</button>') +
    '</div><section class="console"><div class="console-head"><h3>Test console</h3><span>' +
    esc(normal ? "Normal cases" : "Fault cases") +
    " · " +
    (normal ? m.tests.length : m.incidents.length) +
    " tests</span></div>" +
    runtime +
    '<div id="testResults">' +
    testMarkup(report, phase) +
    '</div><div class="actionrow"><button id="next" class="primary" ' +
    (!allPass(report) ||
    (normal && r.proposal.trim().length < 8) ||
    (!normal && !allPass(reportFor("normal", r)))
      ? "disabled"
      : "") +
    ">" +
    (normal ? "Unlock incident tests →" : "Defend your design →") +
    "</button>" +
    (!normal && !allPass(reportFor("normal", r))
      ? '<button id="normalAgain">Rerun normal tests</button>'
      : "") +
    '</div><p class="muted" style="margin-top:10px">Only run code you trust. Tests are local and deterministic.</p></section></section>';
  return spec + code;
}
export function render() {
  disposeSimulation();
  const m = missions[state.current],
    r = rec();
  openedChapters.add(m.act);
  document.body.classList.toggle("focus-mode", state.focus);
  $("focusBtn").textContent = state.focus ? "Exit focus" : "Focus";
  renderNav();
  if (r.stage > 2 && !allPass(reportFor("normal", r))) {
    r.stage = 2;
    save();
  } else if (r.stage > 3 && !allPass(reportFor("incident", r))) {
    r.stage = 3;
    save();
  }
  const stage = r.stage;
  $("main").innerHTML =
    '<section class="hero"><div class="hero-text"><div class="breadcrumb"><span>' +
    esc(chapterLabels[m.act]) +
    "</span><span> / </span><b>Mission " +
    m.id +
    " of " +
    missions.length +
    '</b></div><h1 id="title" tabindex="-1">' +
    esc(m.title) +
    "</h1><p>" +
    esc(m.story) +
    '</p></div><span class="pill"><strong>' +
    m.minutes +
    " min</strong> · " +
    (r.complete ? "Completed" : "Self-paced") +
    '</span></section><nav class="stagebar" aria-label="Mission steps">' +
    stages
      .map(
        (s, i) =>
          '<button class="stage ' +
          (stage === i ? "active " : "") +
          (stageComplete(i, m, r) ? "done" : "") +
          '" data-stage="' +
          i +
          '" ' +
          (!canStage(i, r) ? "disabled" : "") +
          " " +
          (stage === i ? 'aria-current="step"' : "") +
          '><span class="idx">' +
          (stageComplete(i, m, r) ? "✓" : i + 1) +
          "</span><span>" +
          s +
          "</span></button>",
      )
      .join("") +
    '</nav><div class="grid ' +
    (stage < 2 ? "lab-grid" : stage < 4 ? "code-grid" : "") +
    '">' +
    [
      learn,
      predict,
      (m, r) => editor(m, r, "normal"),
      (m, r) => editor(m, r, "incident"),
      (m, r) => defend(m, r) + side(m, r),
    ][stage](m, r) +
    "</div><footer>Faultline lab · Simulated systems and fake money · " +
    esc(langNames[state.language]) +
    ' · <a href="./licenses.txt" target="_blank" rel="noopener noreferrer">Licenses</a></footer>';
  bind(m, r, stage);
  if (stage < 2) mountSimulation(m, r, stage);
}
function bind(m, r, stage) {
  if (m.mode === "design" && (stage === 2 || stage === 3))
    bindDesign(m, r, stage);
  else bindCore(m, r, stage);
  if ($("bookMapInline")) $("bookMapInline").onclick = showBookMap;
  if ($("showSample")) $("showSample").onclick = () => openSample(m);
  if (stage === 1) {
    const move = (i) => {
      if (r.prediction !== m.quiz.answer || i < 0 || i >= m.trace.length)
        return;
      r.trace = i;
      save();
      render();
      const target = document.querySelector('[data-event="' + i + '"]');
      target?.focus({ preventScroll: true });
    };
    $("backTrace").onclick = () => move(r.trace - 1);
    $("stepTrace").onclick = () => move(r.trace + 1);
    if ($("mobileContinue")) $("mobileContinue").onclick = () => toStage(2);
    $("replayTrace").onclick = () => move(0);
    document
      .querySelectorAll("[data-event]")
      .forEach((b) => (b.onclick = () => move(+b.dataset.event)));
    if ($("benchRange")) {
      let e = experiments[m.id],
        v = benchValues[m.id];
      const update = () => {
        v.n = +$("benchRange").value;
        v.op = $("benchMode").value;
        $("benchValue").textContent = v.n;
        $("benchOut").innerHTML = benchOutput(e, v);
      };
      $("benchRange").oninput = update;
      $("benchMode").onchange = update;
    }
  }
}
export function initWorkspace() {
  document.addEventListener("keydown", (e) => {
    if (!$("modal").classList.contains("hidden") && e.key === "Tab") {
      const list = Array.from(
        $("modal").querySelectorAll(
          'button:not(:disabled),input:not(:disabled),a[href],textarea,select,[tabindex="0"]',
        ),
      );
      const visible = list.filter(
        (element) => element.getClientRects().length > 0,
      );
      if (!visible.length) return;
      const first = visible[0],
        last = visible[visible.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === $("modal").querySelector(".modal"))
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}
