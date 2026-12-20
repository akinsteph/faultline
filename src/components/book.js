import { missions, bookIndex, sourceByRef } from "../data/index.js";
import {
  state,
  rec,
  running,
  save,
  langNames,
  reportFor,
  allPass,
  checksum,
} from "../lib/state.js";
import { $, esc, notify } from "../lib/dom.js";
import {
  showModal,
  closeModal,
  render,
  openedChapters,
  clearFilter,
} from "./workspace.js";
import { toStage, canStage, copy } from "../app.js";
export function conceptDeck(m) {
  if (!m.concept_cards?.length) return "";
  return (
    '<section class="concept-deck"><h3>Recall the concepts</h3><p class="muted">Say what each term means in your own words, then reveal the explanation.</p>' +
    m.concept_cards
      .map(
        (c) =>
          '<details class="concept-card"><summary>' +
          esc(c.term) +
          "</summary><p>" +
          esc(c.meaning) +
          "</p></details>",
      )
      .join("") +
    "</section>"
  );
}

export function bookConnections(m) {
  if (!m.book_refs?.length) return "";
  return (
    '<details class="source-note"><summary>Book connections · ' +
    m.book_refs.length +
    "</summary>" +
    m.book_refs
      .map((ref) => {
        const a = sourceByRef[ref];
        return (
          "<p><b>" +
          esc(a.book) +
          "</b><br>Chapter " +
          a.chapter +
          " · " +
          esc(a.title) +
          "</p>"
        );
      })
      .join("") +
    '<p class="muted">Read the linked chapter in your own book after this lab. These exercises teach the concepts in original scenarios.</p><button class="small quiet" id="bookMapInline">Open book map</button></details>'
  );
}
export function showBookMap() {
  const total = bookIndex.reduce((s, b) => s + b.chapters.length, 0);
  showModal(
    '<div class="eyebrow">Architecture library</div><h2>Learn through the books</h2><p>' +
      total +
      " chapters mapped across " +
      bookIndex.length +
      ' editions. Choose a book or jump to a chapter lab. The two DDIA editions share related missions.</p><input type="search" class="navfilter" id="bookSearch" placeholder="Find a book, chapter or topic" aria-label="Search book map"><div id="bookResults"></div><div class="actionrow"><button id="closeModal" class="primary">Close</button></div>',
  );
  function draw() {
    const query = $("bookSearch").value.toLowerCase().trim();
    $("bookResults").innerHTML =
      bookIndex
        .map((b) => {
          const list = b.chapters.filter((c) =>
            [
              b.name,
              c.title,
              c.chapter,
              ...c.missions.map((id) => missions[Number(id) - 1].topic),
            ]
              .join(" ")
              .toLowerCase()
              .includes(query),
          );
          if (!list.length) return "";
          const count = b.chapters.filter(
            (c) => state.records[c.missions[0]]?.complete,
          ).length;
          return (
            '<section class="book-index"><h3>' +
            esc(b.name) +
            '</h3><p class="muted">' +
            esc(b.author) +
            " · " +
            count +
            "/" +
            b.chapters.length +
            " chapter labs complete</p>" +
            list
              .map(
                (c) =>
                  '<div class="book-chapter"><div><b>' +
                  c.chapter +
                  " · " +
                  esc(c.title) +
                  '</b><div class="muted">' +
                  esc(missions[Number(c.missions[0]) - 1].topic) +
                  "</div></div><div>" +
                  c.missions
                    .map(
                      (id, j) =>
                        '<button class="small ' +
                        (state.records[id]?.complete ? "quiet" : "") +
                        '" data-book-jump="' +
                        id +
                        '">' +
                        (state.records[id]?.complete ? "✓ " : "") +
                        (missions[Number(id) - 1].mode === "design"
                          ? "Lab "
                          : "Code ") +
                        id +
                        "</button>",
                    )
                    .join("") +
                  "</div></div>",
              )
              .join("") +
            "</section>"
          );
        })
        .join("") || "<p>No matching chapters.</p>";
    document.querySelectorAll("[data-book-jump]").forEach(
      (b) =>
        (b.onclick = () => {
          if (running) return notify("Wait for the test run.");
          let i = Number(b.dataset.bookJump) - 1;
          closeModal();
          state.current = i;
          rec().visited = true;
          openedChapters.add(missions[i].act);
          clearFilter();
          save();
          render();
          $("nav").classList.remove("open");
          window.scrollTo(0, 0);
          $("title").focus({ preventScroll: true });
        }),
    );
  }
  $("bookSearch").oninput = draw;
  draw();
}
export function designEditor(m, r, phase) {
  const normal = phase === "normal",
    revealed = !!r.compare || r.plan !== undefined,
    report = reportFor(phase, r),
    plan = m.plans[r.plan];
  const cases = normal ? m.tests : m.incidents;
  const left =
    '<section class="panel clear"><h2>' +
    (normal ? "Mission brief" : "Incident command") +
    "</h2><p>" +
    esc(
      normal
        ? m.contract
        : "Your normal case passed. The next checks challenge your design under another condition.",
    ) +
    '</p><div class="rule"><div class="eyebrow">Invariant</div>' +
    esc(m.invariant) +
    "</div>" +
    (normal
      ? '<h3>Success criteria</h3><ul class="design-criteria">' +
        m.tests
          .map((x) => "<li>" + esc(x.input.requirement) + "</li>")
          .join("") +
        '</ul><label class="label" for="proposal">Your architecture proposal</label><textarea id="proposal" class="notearea" placeholder="Describe your own design before comparing the candidates.">' +
        esc(r.proposal) +
        '</textarea><div class="actionrow"><button id="proposalReview" class="small quiet">Copy proposal review request</button></div>'
      : '<div class="incident-note"><strong>Failure scenario</strong><p>' +
        esc(m.trace[2][1]) +
        '</p></div><p class="muted">Run the incident checks to reveal evidence. If your design fails, revise the proposal, return to Build, and test again.</p>') +
    "<details><summary>Request a hint</summary><p>" +
    esc(m.hint) +
    "</p></details><details><summary>Build it in a real project</summary><p>" +
    esc(m.extension) +
    "</p><p>Use PHP, Python, JavaScript or Go. Ask your mentor for an input contract and adversarial tests without a complete solution.</p></details>" +
    bookConnections(m) +
    "</section>";
  const right =
    '<section class="panel editor-panel"><div class="eyebrow">' +
    (normal ? "Model your architecture" : "Test your chosen architecture") +
    "</div><h2>" +
    (normal ? "Compare approaches" : "Inject a failure") +
    '</h2><p class="muted">Each candidate is a simplified scenario model, not a production benchmark or universal best answer.</p>' +
    (normal
      ? revealed
        ? '<div class="design-options">' +
          m.plans
            .map(
              (p, i) =>
                '<button class="design-plan ' +
                (r.plan === i ? "selected" : "") +
                '" data-plan="' +
                i +
                '" aria-pressed="' +
                (r.plan === i) +
                '"><span class="letter">' +
                (r.plan === i ? "✓" : String.fromCharCode(65 + i)) +
                "</span><span><b>" +
                esc(p.label) +
                "</b><small>" +
                esc(p.description) +
                "</small></span></button>",
            )
            .join("") +
          "</div>"
        : '<div class="rule"><b>Start with your own design</b><p>Write a proposal to unlock the modelled alternatives. No complete solution is shown during the lesson.</p><button id="revealCandidates" ' +
          (r.proposal.trim().length < 8 ? "disabled" : "") +
          ">Compare candidates</button></div>"
      : '<div class="rule"><b>' +
        esc(plan?.label || "No candidate selected") +
        "</b><p>" +
        esc(plan?.description || "") +
        "</p></div>") +
    '<div class="actionrow"><button class="primary" id="runDesign" ' +
    (!plan ? "disabled" : "") +
    ">" +
    (normal ? "Run scenario checks" : "Inject incident and test") +
    " →</button>" +
    (!normal
      ? '<button class="quiet" id="revisePlan">Revise design</button>'
      : "") +
    '</div><section class="console"><div class="console-head"><h3>Decision evidence</h3><span>' +
    cases.length +
    ' case checks</span></div><div id="testResults">' +
    designResults(report) +
    '</div><div class="actionrow"><button class="primary" id="next" ' +
    (!allPass(report) ||
    (normal && r.proposal.trim().length < 8) ||
    (!normal && !allPass(reportFor("normal", r)))
      ? "disabled"
      : "") +
    ">" +
    (normal ? "Unlock incident checks →" : "Defend your design →") +
    "</button></div></section></section>";
  return left + right;
}
function designResults(report) {
  if (!report)
    return '<p class="empty">No checks run yet. Select a candidate and test the stated scenario.</p>';
  return (
    '<div class="testsummary"><b>' +
    report.results.filter((x) => x.passed).length +
    " / " +
    report.results.length +
    ' checks passed</b><span class="tag ' +
    (allPass(report) ? "ok" : "danger") +
    '">' +
    (allPass(report) ? "PASS" : "REVISE") +
    "</span></div>" +
    report.results
      .map(
        (x) =>
          '<div class="result"><div class="result-title"><span>' +
          esc(x.input.requirement) +
          '</span><span class="tag ' +
          (x.passed ? "ok" : "danger") +
          '">' +
          (x.passed ? "PASS" : "FAIL") +
          '</span></div><div class="muted" style="margin-top:8px">' +
          (x.passed
            ? "The candidate satisfies this requirement in the stated model."
            : "The candidate does not establish this requirement under the stated assumptions.") +
          "</div></div>",
      )
      .join("") +
    '<p class="muted">Modelled evidence only. Your written proposal still needs independent review and real-system tests.</p>'
  );
}
export function bindDesign(m, r, stage) {
  const phase = stage === 2 ? "normal" : "incident";
  document
    .querySelectorAll("[data-stage]")
    .forEach((b) => (b.onclick = () => toStage(+b.dataset.stage)));
  $("next").onclick = () => toStage(stage + 1);
  if ($("proposal")) {
    $("proposal").oninput = (e) => {
      r.proposal = e.target.value;
      save();
      if ($("revealCandidates"))
        $("revealCandidates").disabled = r.proposal.trim().length < 8;
      $("next").disabled =
        !allPass(reportFor("normal", r)) || r.proposal.trim().length < 8;
      let b = document.querySelector('[data-stage="3"]');
      if (b) b.disabled = !canStage(3, r);
    };
    $("proposalReview").onclick = () => {
      if (r.proposal.trim().length < 8)
        return notify("Write your proposal first.");
      copy(designMentorPrompt(m, r, true));
    };
  }
  if ($("revealCandidates"))
    $("revealCandidates").onclick = () => {
      if (r.proposal.trim().length < 8) return;
      r.compare = true;
      save();
      render();
    };
  document.querySelectorAll("[data-plan]").forEach(
    (b) =>
      (b.onclick = () => {
        r.plan = +b.dataset.plan;
        save();
        render();
      }),
  );
  $("runDesign").onclick = () => {
    let plan = m.plans[r.plan];
    if (!plan) return;
    let cases = phase === "normal" ? m.tests : m.incidents,
      offset = phase === "normal" ? 0 : 2;
    r.reports.design ??= {};
    r.reports.design[phase] = {
      schema: 1,
      mission: m.id,
      language: "design",
      phase,
      checksum: checksum("plan:" + r.plan),
      results: cases.map((c, i) => ({
        ...c,
        actual: plan.checks[offset + i],
        passed: plan.checks[offset + i],
      })),
    };
    save();
    render();
  };
  if ($("revisePlan")) $("revisePlan").onclick = () => toStage(2);
}
export function designMentorPrompt(m, r, proposalOnly = false) {
  return (
    "Act as my principal software engineer, architecture mentor and incident commander. Teach in ELI15 and simplified technical English, using short steps. Do not give a complete solution unless I request it. Review " +
    m.title +
    " (Faultline mission " +
    m.id +
    ").\nProblem: " +
    m.story +
    "\nInvariant: " +
    m.invariant +
    "\nBook connections: " +
    m.book_refs
      .map((ref) => sourceByRef[ref].book + " ch. " + sourceByRef[ref].chapter)
      .join("; ") +
    "\nMy proposal: " +
    r.proposal +
    (proposalOnly
      ? ""
      : "\nScenario candidate: " +
        (m.plans[r.plan]?.description || "None") +
        "\nModelled evidence: " +
        JSON.stringify(r.reports.design || {}) +
        "\nMy defence: " +
        r.defense) +
    "\nChallenge: " +
    m.defense +
    "\nAsk for one trade-off; challenge one assumption; suggest one adversarial test. Score correctness, performance, reliability and simplicity independently based on available evidence. Say which evidence is missing. Do not treat modelled checks as production measurements. Guide me through this practical extension in my chosen language (" +
    langNames[state.language] +
    "): " +
    m.extension
  );
}
