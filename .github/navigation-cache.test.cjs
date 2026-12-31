const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

test("every deployed page requests the versioned navigation script", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "release-manifest.json"), "utf8"));
  for (const file of Object.keys(manifest.files).filter((name) => name.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    if (/<meta[^>]*http-equiv="refresh"/i.test(html)) continue;
    assert.ok(html.includes('src="js/lessons/language-menu.js?v=settings-path-1"'), file);
  }
  const script = fs.readFileSync(path.join(root, "js/lessons/language-menu.js"), "utf8");
  assert.match(script, /link\.href = "pages\/settings\.html"/);
});
