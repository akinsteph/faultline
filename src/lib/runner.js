// Learner-authored JavaScript runs in a disposable worker. This is not a
// security sandbox. Only run code you trust.
export function runWorker(code, input) {
  return new Promise((resolve) => {
    const start = performance.now();
    let worker,
      timer,
      url,
      settled = false;
    const done = (actual, error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      resolve({
        actual,
        error,
        ms: Math.round((performance.now() - start) * 100) / 100,
      });
    };
    try {
      const source =
        "'use strict';\n" +
        code +
        "\nself.onmessage = async ({data}) => {try { const value=await solve(data); self.postMessage({actual:value === undefined ? null : value}); } catch(e){self.postMessage({error:String(e)});} };";
      url = URL.createObjectURL(
        new Blob([source], { type: "text/javascript" }),
      );
      worker = new Worker(url);
      worker.onmessage = (event) =>
        done(event.data.actual ?? null, event.data.error ?? null);
      worker.onerror = (event) => done(null, event.message || "Worker error");
      timer = setTimeout(() => done(null, "Time limit: 3 seconds."), 3000);
      worker.postMessage(input);
    } catch (error) {
      done(null, String(error));
    }
  });
}
