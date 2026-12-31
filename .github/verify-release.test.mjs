import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { stageRelease } from "./verify-release.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("README explains the deployment repository and links to Hundli", async () => {
  const readme = await readFile(path.join(root, "README.md"), "utf8");
  assert.match(readme, /Hangul/);
  assert.match(readme, /https:\/\/hundli\.com\//);
  assert.match(readme, /hundli\.hangul\.webapp/);
  assert.match(readme, /Development and testing/);
});

test("staging excludes repository documentation and retains the release", async () => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), "hundli-release-"));
  try {
    const destination = path.join(temporary, "site");
    const manifest = await stageRelease(root, destination);
    const files = await readdir(destination);
    assert.ok(files.includes("index.html"));
    assert.ok(files.includes("CNAME"));
    assert.ok(!files.includes("README.md"));
    assert.ok(!files.includes(".github"));
    for (const name of Object.keys(manifest.files))
      await readFile(path.join(destination, name));
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});
