import { createHash } from "node:crypto";
import {
  copyFile,
  lstat,
  mkdir,
  readdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const manifestName = "release-manifest.json";

function safePath(name) {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9_./-]+$/.test(name) &&
    name
      .split("/")
      .every(
        (part) =>
          part && part !== "." && part !== ".." && !part.startsWith("."),
      )
  );
}

async function inventory(root, allowDeploymentFiles = false, directory = "") {
  const files = [];
  for (const entry of await readdir(path.join(root, directory), {
    withFileTypes: true,
  })) {
    const name = directory ? directory + "/" + entry.name : entry.name;
    if (
      !directory &&
      (name === manifestName ||
        (allowDeploymentFiles &&
          (name === ".git" || name === ".github" || name === "README.md")))
    )
      continue;
    if (!safePath(name) || entry.isSymbolicLink())
      throw Error("Invalid release path: " + name);
    if (entry.isDirectory())
      files.push(...(await inventory(root, false, name)));
    else if (entry.isFile()) files.push(name);
    else throw Error("Invalid release resource: " + name);
  }
  return files.sort();
}

async function digest(root, name) {
  return createHash("sha256")
    .update(await readFile(path.join(root, name)))
    .digest("hex");
}

export async function createReleaseManifest(root, revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw Error("Invalid source revision");
  const files = await inventory(root);
  if (!files.includes("index.html") || !files.includes("CNAME"))
    throw Error("Incomplete release");
  const hashes = {};
  for (const name of files) hashes[name] = await digest(root, name);
  const manifest = { version: 1, revision, files: hashes };
  await writeFile(
    path.join(root, manifestName),
    JSON.stringify(manifest, null, 2) + "\n",
    { flag: "wx" },
  );
  return manifest;
}

export async function verifyRelease(root, allowDeploymentFiles = false) {
  const manifestPath = path.join(root, manifestName);
  const info = await lstat(manifestPath);
  if (!info.isFile() || info.isSymbolicLink())
    throw Error("Invalid release manifest");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (
    manifest.version !== 1 ||
    !/^[a-f0-9]{40}$/.test(manifest.revision) ||
    !manifest.files ||
    typeof manifest.files !== "object" ||
    Array.isArray(manifest.files)
  )
    throw Error("Invalid release manifest");
  const expected = Object.keys(manifest.files).sort();
  if (
    !expected.includes("index.html") ||
    !expected.includes("CNAME") ||
    expected.some(
      (name) => !safePath(name) || !/^[a-f0-9]{64}$/.test(manifest.files[name]),
    )
  )
    throw Error("Invalid release entries");
  const actual = await inventory(root, allowDeploymentFiles);
  if (JSON.stringify(actual) !== JSON.stringify(expected))
    throw Error("Release inventory differs");
  for (const name of expected)
    if ((await digest(root, name)) !== manifest.files[name])
      throw Error("Release hash differs: " + name);
  return manifest;
}

export async function stageRelease(root, destination) {
  const manifest = await verifyRelease(root, true);
  await mkdir(destination, { recursive: false });
  for (const name of Object.keys(manifest.files)) {
    const target = path.join(destination, name);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(root, name), target);
  }
  return manifest;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const [action, root, argument] = process.argv.slice(2);
  if (!root)
    throw Error("Supply --create, --verify or --stage and a release directory");
  if (action === "--create" && argument)
    await createReleaseManifest(root, argument);
  else if (action === "--verify") await verifyRelease(root);
  else if (action === "--stage" && argument) await stageRelease(root, argument);
  else throw Error("Invalid release command");
  console.log("Release " + action.slice(2) + " completed.");
}
