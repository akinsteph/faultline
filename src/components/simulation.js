import { deriveTrace } from "../lib/trace.js";
import { esc, $ } from "../lib/dom.js";
const symbolFor = (label, i) => {
  let l = label.toLowerCase();
  if (/database|wallet|record|ledger|rows|seat|partition|cache|outbox/.test(l))
    return "▤";
  if (/worker|service|provider|broker|circuit|leader/.test(l)) return "▣";
  return i === 0 ? "↗" : i === 1 ? "↔" : "◉";
};
export function systemLab(m, r, stage) {
  const model = deriveTrace(m, r, stage);
  const {
    scenario: s,
    allowed,
    index: i,
    frame: fr,
    changed,
    order,
    directions,
    event,
    fault,
  } = model;
  const relation = (k, j) => {
    let active = changed[j] || changed[order[k + 1]],
      dir = directions[k],
      broken = model.broken;
    return (
      '<div aria-hidden="true" class="connector ' +
      dir +
      (active ? " active" : "") +
      (broken ? " broken" : "") +
      '">' +
      (active && !broken ? '<i class="packet"></i>' : "") +
      "</div>"
    );
  };
  return (
    '<section class="lab" aria-label="System simulation" data-lab-event="' +
    i +
    '"><div class="lab-head"><strong>System simulation</strong><span>Modelled scenario</span><button id="sceneToggle" class="scene-toggle" aria-pressed="true">3D view</button></div><div class="lab-body"><div class="lab-context"><span>' +
    esc(s.context) +
    "</span><small>Event " +
    (i + 1) +
    " / " +
    s.frames.length +
    '</small></div><div id="faultTable" class="fault-table" aria-hidden="true" hidden></div><div class="system-nodes" aria-label="System component states">' +
    order
      .map((j, k) => {
        const n = s.nodes[j]
          .replace("Buyers A", "Buyer A")
          .replace("Buyers B", "Buyer B");
        return (
          '<div class="sysnode ' +
          (changed[j] ? "changed " : "") +
          (fault && changed[j] ? "fault" : "") +
          '"><div class="nodetype"><span class="node-icon" aria-hidden="true">' +
          symbolFor(n, j) +
          '</span><span class="node-name">' +
          esc(n) +
          '</span></div><div class="node-value">' +
          esc(fr.values[j]) +
          "</div></div>" +
          (k === 2 ? "" : relation(k, j))
        );
      })
      .join("") +
    '</div><div class="lab-status" role="status"><b class="' +
    (fault ? "fault-label" : "") +
    '">' +
    esc(event[0]) +
    "</b><p>" +
    esc(event[1]) +
    '</p></div></div><div class="timeline" aria-label="Event timeline">' +
    m.trace
      .map(
        (t, j) =>
          '<button class="event-button ' +
          (j === i ? "current " : "") +
          (j < i ? "visited" : "") +
          '" data-event="' +
          j +
          '" ' +
          (!allowed || j > i + 1 ? "disabled" : "") +
          " " +
          (j === i ? 'aria-current="step"' : "") +
          '><span class="event-line"></span><span>' +
          esc(t[0]) +
          "</span></button>",
      )
      .join("") +
    "</div>" +
    (stage === 1
      ? '<div class="lab-controls"><button id="backTrace" ' +
        (!allowed || i === 0 ? "disabled" : "") +
        '>← Previous</button><button id="replayTrace" ' +
        (!allowed || i === 0 ? "disabled" : "") +
        ">Reset</button><span>" +
        (i + 1 + " of " + s.frames.length) +
        '</span><button class="accent-control" id="stepTrace" ' +
        (!allowed || i === s.frames.length - 1 ? "disabled" : "") +
        ">Next event</button></div>"
      : "") +
    (stage === 1 && allowed && i === s.frames.length - 1
      ? '<div class="mobile-continue"><button class="primary" id="mobileContinue">Continue to ' +
        (m.mode === "design" ? "design" : "coding") +
        " workspace</button></div>"
      : "") +
    '</section><p class="lab-caption">Illustrative states, not a live database or network.</p>'
  );
}

// Use the semantic snapshot even if canvas rendering is unavailable.
let rendererModule,
  generation = 0,
  view3D = true;
try {
  view3D = localStorage.getItem("faultline-3d") !== "false";
} catch {}
export function disposeSimulation() {
  generation++;
  rendererModule?.pause();
}
export async function mountSimulation(m, r, stage) {
  const target = $("faultTable"),
    toggle = $("sceneToggle"),
    model = deriveTrace(m, r, stage);
  if (!target || !toggle) return;
  const token = ++generation;
  toggle.setAttribute("aria-pressed", String(view3D));
  toggle.textContent = view3D ? "3D view" : "Text view";
  toggle.onclick = () => {
    view3D = !view3D;
    try {
      localStorage.setItem("faultline-3d", String(view3D));
    } catch {}
    rendererModule?.pause();
    mountSimulation(m, r, stage);
  };
  if (!view3D) {
    target.hidden = true;
    toggle.title = "Switch to 3D view";
    return;
  }
  target.hidden = false;
  target.classList.add("scene-loading");
  try {
    rendererModule ??= await import("./fault-table.js");
    if (token !== generation || !target.isConnected) return;
    rendererModule.draw(target, model);
    target.classList.remove("scene-loading");
    toggle.title = "Switch to text view";
  } catch (error) {
    if (token !== generation) return;
    target.hidden = true;
    target.classList.remove("scene-loading");
    toggle.textContent = "Text view";
    toggle.setAttribute("aria-pressed", "false");
    view3D = false;
    toggle.title = "3D unavailable on this device. Try again to enable.";
    toggle.textContent = "Text view";
  }
}
