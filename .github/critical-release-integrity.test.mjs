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

test("the published speech worker trims only a separated final siot release", async () => {
  const { default: vm } = await import("node:vm");
  const { readFile } = await import("node:fs/promises");
  let cacheName;
  const context = vm.createContext({
    URL, Float32Array, importScripts() {},
    self: { location: { href: "https://example.test/js/MeloPacedWorker.js" } },
    ort: { env: { wasm: {} } },
    caches: { open: async name => { cacheName = name; return {}; } },
  });
  vm.runInContext(await readFile(path.join(root, "js/MeloPacedWorker.js"), "utf8"), context);
  const audio = new Float32Array(300);
  audio.fill(0.5, 10, 120);
  audio.fill(0.6, 190, 240);
  const trimmed = context.removeReleasedSiot(audio, "갓", 1000);
  assert.equal(trimmed.length, 128);
  assert.equal(trimmed[50], 0.5);
  assert.equal(trimmed[127], 0);
  assert.equal(audio[119], 0.5);
  assert.equal(context.removeReleasedSiot(audio, "각", 1000), audio);
  assert.equal(context.removeReleasedSiot(audio, "가", 1000), audio);
  await context.audioCache("갓");
  assert.equal(cacheName, "hundli-melo-paced-split-v6");
});

test("published lesson columns and partial rows are centered", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(path.join(root, "css/sound-map/centered-lessons.css"), "utf8");
  const entry = await readFile(path.join(root, "css/sound-map.css"), "utf8");
  assert.match(entry, /@import url\("\.\/sound-map\/centered-lessons\.css"\)/);
  assert.match(css, /\.article\s*\{\s*width: 100%;\s*max-width: none;\s*margin-inline: auto;/);
  assert.match(css, /\.article > \.container\s*\{\s*max-width: 100%;\s*margin-inline: auto;\s*translate: none;/);
  assert.match(css, /display: flex;\s*flex-wrap: wrap;\s*align-items: flex-start;\s*justify-content: center;/);
  assert.match(css, /\.paired-lesson-sections:not\(:has\(> \.col-md-6 \+ \.col-md-6\)\) > \.col-md-6\s*\{\s*translate: none;/);
  assert.doesNotMatch(css, /\.module-top-nav|\.module-nav-link/);
});

test("Hangul Wing returns to visible sessions with localized accessible names", async () => {
  const { readFile } = await import("node:fs/promises");
  const { createContext, runInContext } = await import("node:vm");
  const read = p => readFile(path.join(root, p), "utf8");
  const html = await read("sessions/hangul_wing.html");
  for (const selector of ["module-top-nav", "module-pagination"]) {
    const nav = html.match(new RegExp('<nav class="' + selector + '"[\\s\\S]*?</nav>'));
    assert.ok(nav, selector);
    const links = [...nav[0].matchAll(/<a\b[\s\S]*?<\/a\s*>/g)].map(m => m[0]);
    assert.equal(links.length, 2, selector);
    assert.match(links[0], /rel="prev"/);
    assert.match(links[0], /href="sessions\/composite_consonants\.html"/);
    assert.match(links[1], /data-nav-return="true"/);
    assert.match(links[1], /data-nav-title="All sessions"/);
    assert.match(links[1], /href="index\.html#sessions"/);
    assert.match(links[1], /aria-label="All sessions"/);
  }
  assert.match(await read("index.html"), /id="sessions"/);
  const makeLink = attrs => ({
    getAttribute: key => attrs[key],
    hasAttribute: key => Object.hasOwn(attrs, key),
    setAttribute: (key, value) => { attrs[key] = value; },
  });
  const previous = {rel:"prev", "data-nav-title":"Composite Consonants"};
  const back = {rel:"next", "data-nav-title":"All sessions", "data-nav-return":"true"};
  const links = [makeLink(previous), makeLink(back)];
  const languages = Object.fromEntries(["en","ko","ja","es","zh","fr","de","pt","hi","ar"].map(k => [k,{name:k,locale:k}]));
  const document = {
    documentElement:{}, title:"Hangul Wing", body:{}, addEventListener(){},
    createTreeWalker: () => ({nextNode: () => null}),
    querySelector: () => null,
    querySelectorAll: s => s === ".module-nav-link[data-nav-title]" ? links : [],
  };
  const ctx = createContext({document, HundliResources:{languages}, HundliTranslationData:{},
    NodeFilter:{SHOW_TEXT:4}, localStorage:{getItem:()=>null}, Intl});
  ctx.window = ctx;
  runInContext(await read("js/translations/interface.js"), ctx);
  runInContext(await read("js/korean-localization.js"), ctx);
  for (const language of Object.keys(languages)) {
    ctx.HundliLocalization.apply(language);
    const get = key => ctx.HundliKeywords.get(key,language) || key;
    if (language !== "en") assert.ok(ctx.HundliKeywords.get("All sessions",language), language);
    assert.equal(back["aria-label"], get("All sessions"), language);
    assert.equal(previous["aria-label"], get("Previous") + ": " + get("Composite Consonants"), language);
  }
  ctx.HundliLocalization.apply("ko");
  assert.equal(back["aria-label"], "모든 수업");
  ctx.HundliLocalization.apply("en");
  assert.equal(back["aria-label"], "All sessions");
});
