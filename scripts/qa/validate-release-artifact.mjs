import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const openNextRoot = path.resolve(projectRoot, ".open-next");
const tracePath = path.resolve(
  projectRoot,
  ".next",
  "server",
  "app",
  "api",
  "map-entities",
  "route.js.nft.json",
);
const traceDirectory = path.dirname(tracePath);

function isForbiddenRelativePath(relativePath) {
  const segments = relativePath
    .split(/[\\/]+/)
    .filter(Boolean)
    .map((segment) => segment.toLowerCase());

  if (
    segments.includes(".local") ||
    segments.includes(".git") ||
    segments.includes(".dev.vars") ||
    segments.some(
      (segment) => segment === ".env" || segment.startsWith(".env."),
    )
  ) {
    return true;
  }

  const joined = segments.join("/");
  return (
    joined.includes("scripts/etl/cleaned/") ||
    joined.endsWith("scripts/etl/cleaned") ||
    joined.includes("etl/data/raw/") ||
    joined.endsWith("etl/data/raw")
  );
}

async function collectFiles(directoryPath) {
  const files = [];
  const entries = await readdir(directoryPath, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(directoryPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(entryPath)));
      continue;
    }
    if (entry.isFile()) {
      files.push(entryPath);
    }
  }

  return files;
}

const trace = JSON.parse(await readFile(tracePath, "utf8"));
if (!Array.isArray(trace.files)) {
  throw new Error(`Invalid Next.js trace manifest: ${tracePath}`);
}

const forbiddenTraceEntries = trace.files.filter((filePath) => {
  if (typeof filePath !== "string") {
    return true;
  }
  const absolutePath = path.resolve(traceDirectory, filePath);
  return isForbiddenRelativePath(path.relative(projectRoot, absolutePath));
});

const artifactFiles = await collectFiles(openNextRoot);
const artifactRows = await Promise.all(
  artifactFiles.map(async (filePath) => ({
    filePath,
    bytes: (await stat(filePath)).size,
    relativePath: path.relative(openNextRoot, filePath),
  })),
);
const forbiddenArtifactEntries = artifactRows.filter(({ relativePath }) =>
  isForbiddenRelativePath(relativePath),
);

if (forbiddenTraceEntries.length > 0 || forbiddenArtifactEntries.length > 0) {
  throw new Error(
    [
      "Release artifact contains forbidden local, ETL, environment, or Git files.",
      ...forbiddenTraceEntries
        .slice(0, 5)
        .map((filePath) => `trace: ${filePath}`),
      ...forbiddenArtifactEntries
        .slice(0, 5)
        .map(({ relativePath }) => `artifact: ${relativePath}`),
    ].join("\n"),
  );
}

const totalBytes = artifactRows.reduce((sum, row) => sum + row.bytes, 0);

console.log("PASS release artifact validation");
console.log(
  JSON.stringify(
    {
      traceFiles: trace.files.length,
      artifactFiles: artifactRows.length,
      artifactBytes: totalBytes,
      artifactMiB: Number((totalBytes / 1024 / 1024).toFixed(2)),
      forbiddenTraceEntries: forbiddenTraceEntries.length,
      forbiddenArtifactEntries: forbiddenArtifactEntries.length,
    },
    null,
    2,
  ),
);
