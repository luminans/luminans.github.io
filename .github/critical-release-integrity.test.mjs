import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createReleaseManifest, verifyRelease } from "./verify-release.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

test("the published inventory matches its manifest", async () => {
  const manifest = await verifyRelease(root, true);
  assert.ok(manifest.files["js/MeloPaced.js"]);
  assert.ok(manifest.files["pages/settings.html"]);
  assert.ok(manifest.files["js/HangulHtmlConstants.js"]);
  assert.equal(manifest.files["HangulHtmlConstants.js"], undefined);
});

test("a changed runtime resource is rejected until its manifest is regenerated", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "hundli-integrity-"));
  try {
    await mkdir(path.join(dir, "js"));
    await writeFile(path.join(dir, "index.html"), "<!doctype html>");
    await writeFile(path.join(dir, "CNAME"), "hundli.com\n");
    await writeFile(path.join(dir, "js", "runtime.js"), "void 0;\n");
    await createReleaseManifest(dir, "a".repeat(40));
    await verifyRelease(dir);
    await writeFile(path.join(dir, "js", "runtime.js"), "void 1;\n");
    await assert.rejects(() => verifyRelease(dir), /Release hash differs: js\/runtime.js/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
