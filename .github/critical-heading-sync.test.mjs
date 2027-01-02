import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = file => readFileSync(path.join(root, file), "utf8");
const languages = ["en", "ko", "ja", "es", "zh", "fr", "de", "pt", "hi", "ar"];

test("heading ink uses a shared baseline with locale-aware sizing (#21)", () => {
  const css = read("css/typography.css");
  assert.match(css, /--heading-ink-box: 1.2cap/);
  assert.match(css, /h4:is\(\[data-closed-syllable\], \[data-notes-letter\], \[data-vowel-order\]\) .inline-hangul-letter/);
  assert.match(css, /vertical-align: calc\(0px - var\(--heading-descent\) - var\(--heading-ink-box\) \* 0.06875\)/);
  assert.match(css, /height: calc\(var\(--heading-ink-box\) \* 0.8867\)/);
  for (const lang of ["ko","ja","zh","hi","ar"]) assert.ok(css.includes(":lang("+lang+")"));
  assert.doesNotMatch(read("css/sound-map/responsive-and-controls.css"),
    /html\[lang="ko"\] h4\[data-closed-syllable\] .inline-hangul-svg/);
});

test("closed and notes headings retain their glyph position when localized (#21)", () => {
  const heading = (dataset) => ({
    dataset, childNodes: [{nodeType:3,nodeValue:""}, {nodeType:1}, {nodeType:3,nodeValue:""}],
    querySelector: () => ({}),
  });
  const closed = heading({closedSyllable:"ㅁ"});
  const notes = heading({notesLetter:"ㆁ"});
  const document = {
    documentElement:{}, title:"", body:{}, addEventListener(){},
    createTreeWalker: () => ({nextNode: () => null}), querySelector: () => null,
    querySelectorAll: s => s === "h4[data-closed-syllable]" ? [closed] :
      s === "h4[data-notes-letter]" ? [notes] : [],
  };
  const ctx = createContext({document, HundliResources:{languages:Object.fromEntries(
    languages.map(k=>[k,{name:k,locale:k}]))}, HundliTranslationData:{},
    NodeFilter:{SHOW_TEXT:4}, localStorage:{getItem:()=>null,setItem(){}}, Intl});
  ctx.window = ctx;
  runInContext(read("js/translations/interface.js"),ctx);
  runInContext(read("js/translations/consonants-and-syllables.js"),ctx);
  runInContext(read("js/translations/vowels.js"),ctx);
  runInContext(read("js/keyword-translations.js"),ctx);
  runInContext(read("js/korean-localization.js"),ctx);
  for (const lang of languages) {
    ctx.HundliLocalization.apply(lang);
    for (const [h, glyph, key] of [[closed,"ㅁ","Closed Syllables by ㅁ"],[notes,"ㆁ","Notes on ㆁ*"]]) {
      const actual = (h.childNodes[0].nodeValue+glyph+h.childNodes[2].nodeValue).replace(/\u00a0/g," ");
      assert.equal(actual, ctx.HundliKeywords.get(key,lang) || key, lang);
    }
    if (lang === "ko") assert.equal(closed.childNodes[2].nodeValue, "로 닫는 음절");
  }
  for (const file of ["sessions/basic_vowels.html","sessions/basic_consonants.html","sessions/primitive_letters/index.html"]) {
    assert.match(read(file), /data-closed-syllable=/);
  }
});

test("quiet lesson recordings are balanced without clipping (#21)", () => {
  const ctx = createContext({});
  runInContext(read("js/SyllablePlayback.js"),ctx);
  const buffer = samples => ({numberOfChannels:1,getChannelData:()=>samples});
  const quiet = new Float32Array([0.2,-0.3]);
  ctx.balanceLessonRecording(buffer(quiet),"0c");
  assert.ok(Math.abs(quiet[0] - 0.318) < 0.0001);
  const loud = new Float32Array([0.9,-0.8]);
  ctx.balanceLessonRecording(buffer(loud),"0c");
  assert.ok(Math.abs(loud[0] - 0.95) < 0.0001);
  const unchanged = new Float32Array([0.2,-0.3]);
  ctx.balanceLessonRecording(buffer(unchanged),"unknown");
  assert.ok(Math.abs(unchanged[0] - 0.2) < 0.0001);
});
