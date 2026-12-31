const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),p=require("node:path");
const root=p.resolve(__dirname,"..");
test("only the home page is HTML at the root",()=>{
  assert.deepEqual(fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()&&e.name.endsWith(".html")).map(e=>e.name),["index.html"]);
});
test("settings and contact are present in pages and settings navigation uses its new path",()=>{
  const read=f=>fs.readFileSync(p.join(root,f),"utf8");
  assert.match(read("pages/settings.html"),/<base href="\.\.\/"\s*\/>/);
  assert.match(read("pages/settings.html"),/href="pages\/contact.html"/);
  assert.match(read("pages/contact.html"),/Contact/);
  assert.match(read("js/lessons/language-menu.js"),/link\.href = "pages\/settings.html"/);
});
test("all session destinations in navigation exist",()=>{
  const text=fs.readFileSync(p.join(root,"js/sessions.js"),"utf8");
  for(const m of text.matchAll(/href: "(sessions\/[^"]+\.html)"/g))
    assert.ok(fs.existsSync(p.join(root,m[1])),m[1]);
});