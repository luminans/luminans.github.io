import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const web = new Set([".html", ".css", ".js"]);
const other = new Set([".mjs", ".cjs", ".py", ".ps1"]);

export function classifySize(name, lines) {
  const ext = path.extname(name).toLowerCase();
  const limits = web.has(ext) ? [500, 1000] : other.has(ext) ? [100, 150] : null;
  if (!limits) return null;
  return { name, lines, status: lines > limits[1] ? "fail" : lines > limits[0] ? "review" : "pass" };
}

export async function inventory(root) {
  const result = [];
  async function walk(dir) {
    for (const entry of await readdir(path.join(root, dir), { withFileTypes: true })) {
      const name = dir ? dir + "/" + entry.name : entry.name;
      // Git internals and documented third-party dependencies are not authored modules.
      if (name === ".git" || name === "vendor") continue;
      if (entry.isDirectory()) await walk(name);
      else if (entry.isFile() && (web.has(path.extname(name).toLowerCase()) || other.has(path.extname(name).toLowerCase()))) {
        const content = await readFile(path.join(root, name), "utf8");
        const lines = content.length ? content.split(/\r?\n/).length - Number(content.endsWith("\n")) : 0;
        result.push(classifySize(name, lines));
      }
    }
  }
  await walk("");
  return result.sort((a,b) => a.name.localeCompare(b.name));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await inventory(path.resolve(process.argv[2] || "."));
  for (const row of report.filter(x => x.status !== "pass"))
    console.log(row.status + " " + row.lines + " " + row.name);
  if (report.some(x => x.status === "fail")) process.exitCode = 1;
}
