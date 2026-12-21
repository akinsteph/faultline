import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) =>
  readFileSync(new URL(path, import.meta.url), "utf8").trim();
test("the public distribution includes its project and bundled third-party licenses", () => {
  const notices = read("../public/licenses.txt");
  for (const path of [
    "../LICENSE",
    "../node_modules/three/LICENSE",
    "../docs/FONT-LICENSE.txt",
  ]) {
    assert.ok(
      notices.includes(read(path)),
      `Missing or outdated license: ${path}`,
    );
  }
});
