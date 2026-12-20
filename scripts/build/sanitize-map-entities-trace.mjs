import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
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
const forbiddenRoots = [
  path.resolve(projectRoot, ".local"),
  path.resolve(projectRoot, "scripts", "etl", "cleaned"),
  path.resolve(projectRoot, "etl", "data", "raw"),
];

function isWithinRoot(candidatePath, rootPath) {
  const relativePath = path.relative(rootPath, candidatePath);
  return (
    relativePath === "" ||
    (relativePath !== ".." &&
      !relativePath.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relativePath))
  );
}

function isForbiddenTraceEntry(filePath) {
  const resolvedPath = path.resolve(traceDirectory, filePath);
  return forbiddenRoots.some((rootPath) =>
    isWithinRoot(resolvedPath, rootPath),
  );
}

const trace = JSON.parse(await readFile(tracePath, "utf8"));
if (!Array.isArray(trace.files)) {
  throw new Error(`Invalid Next.js trace manifest: ${tracePath}`);
}

const originalFileCount = trace.files.length;
trace.files = trace.files.filter(
  (filePath) =>
    typeof filePath === "string" && !isForbiddenTraceEntry(filePath),
);

const forbiddenEntries = trace.files.filter(isForbiddenTraceEntry);
if (forbiddenEntries.length > 0) {
  throw new Error(
    `Forbidden runtime or ETL files remain in ${tracePath}: ${forbiddenEntries
      .slice(0, 3)
      .join(", ")}`,
  );
}

await writeFile(tracePath, `${JSON.stringify(trace)}\n`, "utf8");

console.log(
  `Sanitized map-entities trace: removed ${
    originalFileCount - trace.files.length
  } forbidden runtime/ETL file(s); ${trace.files.length} file(s) remain.`,
);
