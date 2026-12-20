import { esc } from "../lib/dom.js";
export const benchValues = {};
export const experiments = {
  "01": {
    title: "Change the demand",
    desc: "Change how many buyers want the available tickets.",
    label: "Buyers",
    min: 1,
    max: 12,
    initial: 2,
    other: "Seats",
    options: [
      ["1", "1 seat"],
      ["3", "3 seats"],
      ["6", "6 seats"],
    ],
    value: "1",
    run: (n, op) => {
      let stock = +op,
        a = Math.min(stock, n);
      return [
        ["Accepted", a],
        ["Rejected", n - a],
        ["Remaining", stock - a],
      ];
    },
  },
  "02": {
    title: "Race the withdrawals",
    desc: "Two requests each read the original balance. Compare that result with a serialized model.",
    label: "Amount per request (₦)",
    min: 10,
    max: 100,
    initial: 60,
    other: "Execution",
    options: [
      ["race", "Concurrent stale reads"],
      ["serial", "One at a time"],
    ],
    value: "race",
    run: (n, op) => {
      let a = op === "race" ? 2 : Math.min(2, Math.floor(100 / n)),
        stored = op === "race" ? 100 - n : 100 - a * n;
      return [
        ["Approved total", "₦" + a * n, a * n > 100],
        ["Stored balance", "₦" + stored],
        [
          "Ledger gap",
          "₦" + Math.abs(100 - a * n - stored),
          100 - a * n !== stored,
        ],
      ];
    },
  },
  "09": {
    title: "Watch cached data expire",
    desc: "At t=0 the database value is free. At t=2 it changes to booked. The cache still has its t=0 value.",
    label: "Read at time t",
    min: 0,
    max: 12,
    initial: 3,
    other: "TTL",
    options: [
      ["2", "2 units"],
      ["5", "5 units"],
      ["8", "8 units"],
    ],
    value: "5",
    run: (n, op) => {
      let hit = n < +op,
        db = n < 2 ? "free" : "booked",
        out = hit ? "free" : db;
      return [
        ["Database", db],
        ["Read result", out, out !== db],
        ["Cache", hit ? "Hit" : "Miss / reload"],
      ];
    },
  },
  11: {
    title: "Try a stale writer",
    desc: "Worker B already stored token 2. Send an older or newer token to the protected record.",
    label: "Incoming token",
    min: 1,
    max: 5,
    initial: 1,
    other: "Resource check",
    options: [
      ["fence", "Reject stale tokens"],
      ["none", "No token check"],
    ],
    value: "fence",
    run: (n, op) => {
      let allowed = op === "none" || n > 2;
      return [
        ["Incoming token", n],
        ["Write", allowed ? "Accepted" : "Rejected", allowed && n <= 2],
        ["Stored value", allowed ? "New write" : "B retained"],
      ];
    },
  },
  13: {
    title: "Load the queue",
    desc: "A burst arrives to an empty queue. Workers can process 2 jobs per tick.",
    label: "Arrivals",
    min: 1,
    max: 20,
    initial: 8,
    other: "Capacity",
    options: [
      ["3", "3 slots"],
      ["5", "5 slots"],
      ["10", "10 slots"],
    ],
    value: "5",
    run: (n, op) => {
      let a = Math.min(n, +op);
      return [
        ["Admitted", a],
        ["Rejected", n - a, n > a],
        ["Drain ticks", Math.ceil(a / 2)],
      ];
    },
  },
  18: {
    title: "Replay a payment",
    desc: "Every retry submits an identical purchase request worth ₦500.",
    label: "Total attempts",
    min: 1,
    max: 8,
    initial: 3,
    other: "Key strategy",
    options: [
      ["same", "Reuse original key"],
      ["new", "New key per attempt"],
    ],
    value: "same",
    run: (n, op) => {
      let a = op === "same" ? 1 : n;
      return [
        ["Payment effects", a, a > 1],
        ["Charged", "₦" + 500 * a, a > 1],
        ["Replays", n - a],
      ];
    },
  },
  23: {
    title: "Partition the cluster",
    desc: "Change how many of the five nodes remain reachable. A majority must acknowledge a commit in this model.",
    label: "Reachable nodes",
    min: 1,
    max: 5,
    initial: 3,
    other: "Cluster",
    options: [["5", "5 nodes"]],
    value: "5",
    run: (n) => [
      ["Quorum", 3],
      ["Reachable", n],
      ["Can commit", n >= 3 ? "Yes" : "No", n < 3],
    ],
  },
  25: {
    title: "Make the tail slower",
    desc: "99 requests take 20 ms. One request is slow. Compare the mean with the highest observed latency.",
    label: "Slow request (ms)",
    min: 20,
    max: 1000,
    step: 20,
    initial: 500,
    other: "Requests",
    options: [["100", "100 requests"]],
    value: "100",
    run: (n) => [
      ["Mean (ms)", ((99 * 20 + n) / 100).toFixed(1)],
      ["P99 (ms)", 20],
      ["Max (ms)", n, n > 200],
    ],
  },
  26: {
    title: "Trip the breaker",
    desc: "The provider fails on every attempted call. A closed circuit opens when the consecutive-failure threshold is reached.",
    label: "Calls",
    min: 1,
    max: 12,
    initial: 6,
    other: "Failure threshold",
    options: [
      ["2", "2 failures"],
      ["4", "4 failures"],
      ["6", "6 failures"],
    ],
    value: "2",
    run: (n, op) => {
      let a = Math.min(n, +op);
      return [
        ["Provider calls", a],
        ["Blocked", n - a],
        ["Circuit", n >= +op ? "Open" : "Closed", n >= +op],
      ];
    },
  },
};
export function bench(m) {
  const e = experiments[m.id];
  if (!e) return "";
  const v = (benchValues[m.id] ??= { n: e.initial, op: e.value });
  return (
    '<section class="experiment"><h3>' +
    esc(e.title) +
    "</h3><p>" +
    esc(e.desc) +
    '</p><div class="bench-controls"><label>' +
    esc(e.label) +
    ' <strong id="benchValue">' +
    v.n +
    '</strong><input id="benchRange" type="range" min="' +
    e.min +
    '" max="' +
    e.max +
    '" step="' +
    (e.step || 1) +
    '" value="' +
    v.n +
    '"></label><label>' +
    esc(e.other) +
    '<select id="benchMode">' +
    e.options
      .map(
        ([k, t]) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (k === v.op ? "selected" : "") +
          ">" +
          esc(t) +
          "</option>",
      )
      .join("") +
    '</select></label></div><div id="benchOut" class="bench-out" aria-live="polite">' +
    benchOutput(e, v) +
    '</div><div class="bench-note">Simplified model. These are calculated outcomes, not measured production data.</div></section>'
  );
}
export function benchOutput(e, v) {
  const values = e.run(v.n, v.op);
  const metrics = values
    .map(
      ([l, x, b]) =>
        '<div><b class="' +
        (b ? "alert" : "") +
        '">' +
        esc(x) +
        "</b><span>" +
        esc(l) +
        "</span></div>",
    )
    .join("");
  return metrics + comparisonChart(e, values);
}

const chartDefinitions = {
  "01": {
    indices: [0, 1],
    unit: "buyers",
    title: "Demand accepted versus rejected",
  },
  "02": {
    indices: [0, 1, 2],
    unit: "₦",
    title: "Approved amount, balance and ledger gap",
  },
  13: { indices: [0, 1], unit: "jobs", title: "Jobs admitted versus rejected" },
  18: {
    indices: [0, 2],
    unit: "attempts",
    title: "Payment effects versus replays",
  },
  23: {
    indices: [0, 1],
    unit: "nodes",
    title: "Quorum required versus reachable",
  },
  25: {
    indices: [0, 1, 2],
    unit: "ms",
    title: "Mean, p99 and slowest request",
  },
  26: { indices: [0, 1], unit: "calls", title: "Calls sent versus blocked" },
};
function comparisonChart(e, values) {
  const id = Object.keys(experiments).find((key) => experiments[key] === e),
    spec = chartDefinitions[id];
  if (!spec) return "";
  const selected = spec.indices.map((i) => {
    const [label, value, alert] = values[i];
    return {
      label,
      value,
      alert,
      number: Number(String(value).replace(/[^0-9.-]/g, "")),
    };
  });
  if (selected.some((x) => !Number.isFinite(x.number) || x.number < 0))
    return "";
  const max = Math.max(1, ...selected.map((x) => x.number));
  return (
    '<figure data-picture class="comparison-picture" aria-label="' +
    esc(spec.title) +
    '"><figcaption>' +
    esc(spec.title) +
    " <span>Modelled " +
    esc(spec.unit) +
    "</span></figcaption>" +
    selected
      .map(
        (x, i) =>
          '<div class="comparison-row"><div class="comparison-label">' +
          esc(x.label) +
          " <strong>" +
          esc(x.value) +
          (spec.unit === "ms" ? " ms" : "") +
          '</strong></div><div class="comparison-track" aria-hidden="true"><div class="comparison-bar ' +
          (x.alert ? "fault" : i === 0 ? "emphasis" : "secondary") +
          '" style="--amount:' +
          (100 * x.number) / max +
          '%"></div></div></div>',
      )
      .join("") +
    '<div class="comparison-scale"><span>0</span><span>' +
    esc(spec.unit === "₦" ? "₦" + max : max + " " + spec.unit) +
    "</span></div></figure>"
  );
}
