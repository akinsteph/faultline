import { scenes } from "../data/index.js";

export function deriveTrace(mission, record, stage) {
  const scenario = scenes[mission.id];
  const index = stage === 0 ? 0 : record.trace;
  const frame = scenario.frames[index];
  const previous = index ? scenario.frames[index - 1] : frame;
  const changed = frame.values.map((value, i) => value !== previous.values[i]);
  const hubLast = ["01", "02", "05", "06", "07", "11"].includes(mission.id);
  const hubMid = ["04", "22", "28"].includes(mission.id);
  const sourceFirst = ["17", "19"].includes(mission.id);
  const order = hubLast ? [0, 2, 1] : sourceFirst ? [1, 0, 2] : [0, 1, 2];
  const directions =
    mission.mode === "design" || mission.mode === "code"
      ? ["none", "none"]
      : hubLast || hubMid
        ? ["right", "left"]
        : sourceFirst
          ? ["left", "right"]
          : ["12", "15", "23", "24", "27"].includes(mission.id)
            ? ["none", "none"]
            : ["right", "right"];
  const broken = mission.id === "23" && index > 0;
  return {
    scenario,
    index,
    frame,
    changed,
    order,
    directions,
    broken,
    fault: frame.tone === "fault",
    event: mission.trace[index],
    allowed: stage === 1 && record.prediction === mission.quiz.answer,
    nodes: order.map((id) => ({
      label: scenario.nodes[id],
      value: frame.values[id],
      changed: changed[id],
      kind: /database|wallet|record|ledger|rows|seat|partition|cache|outbox/i.test(
        scenario.nodes[id],
      )
        ? "store"
        : /worker|service|provider|broker|circuit|leader|system|function/i.test(
              scenario.nodes[id],
            )
          ? "server"
          : "client",
    })),
    edges: directions.map((direction, i) => ({
      direction,
      active: changed[order[i]] || changed[order[i + 1]],
      broken,
    })),
  };
}
