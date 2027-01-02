import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { classifySize, inventory } from "./module-size.mjs";

test("module limits include physical lines and inspect nested outputs", async () => {
  for (const [n,status] of [[500,"pass"],[501,"review"],[1000,"review"],[1001,"fail"]])
    assert.equal(classifySize("nested/page.html",n).status,status);
  for (const [n,status] of [[100,"pass"],[101,"review"],[150,"review"],[151,"fail"]])
    assert.equal(classifySize("nested/test.mjs",n).status,status);
  const root = await mkdtemp(path.join(os.tmpdir(),"hundli-size-"));
  try {
    for (const dir of ["sessions","css","js","tests","build","vendor"])
      await mkdir(path.join(root,dir));
    for (const [file,n] of [["sessions/hundlism.html",747],["sessions/hangul_wing.html",1154],
      ["css/lesson.css",500],["js/fragment.js",501],["tests/check.mjs",151],
      ["build/bundle.js",1001],["vendor/dependency.js",2000]])
      await writeFile(path.join(root,file),"\n".repeat(n));
    const rows = Object.fromEntries((await inventory(root)).map(x=>[x.name,x.status]));
    assert.equal(rows["sessions/hundlism.html"],"review");
    assert.equal(rows["sessions/hangul_wing.html"],"fail");
    assert.equal(rows["css/lesson.css"],"pass");
    assert.equal(rows["js/fragment.js"],"review");
    assert.equal(rows["tests/check.mjs"],"fail");
    assert.equal(rows["build/bundle.js"],"fail");
    assert.equal(rows["vendor/dependency.js"],undefined);
  } finally { await rm(root,{recursive:true,force:true}); }
});
