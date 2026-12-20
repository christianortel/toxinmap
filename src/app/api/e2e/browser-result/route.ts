import { NextResponse } from "next/server";
import { z } from "zod";

const browserResultSchema = z.object({
  runId: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  status: z.enum(["running", "pass", "fail"]),
  step: z.string().min(1).max(120),
  message: z.string().min(1).max(1000),
  payload: z.string().max(50_000),
});

const runIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);

type BrowserResult = z.infer<typeof browserResultSchema> & {
  recordedAt: string;
};

declare global {
  // Persist local browser-QA progress across route-module reloads without tracing
  // workstation files into production bundles.
  var __toxinmapBrowserResultStore: Map<string, BrowserResult> | undefined;
}

const browserResultStore =
  globalThis.__toxinmapBrowserResultStore ?? new Map<string, BrowserResult>();

if (process.env.NODE_ENV !== "production") {
  globalThis.__toxinmapBrowserResultStore = browserResultStore;
}

function productionNotFound() {
  return NextResponse.json({ error: "Not found." }, { status: 404 });
}

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") return productionNotFound();

  const url = new URL(request.url);
  const runId = runIdSchema.safeParse(url.searchParams.get("runId"));
  if (!runId.success) {
    return NextResponse.json({ error: "Missing runId." }, { status: 400 });
  }

  const result = browserResultStore.get(runId.data);
  if (!result) {
    return NextResponse.json({ error: "Result not found." }, { status: 404 });
  }

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return productionNotFound();

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 64_000) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  const parsed = browserResultSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid browser e2e payload.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  browserResultStore.set(parsed.data.runId, {
    ...parsed.data,
    recordedAt: new Date().toISOString(),
  });

  while (browserResultStore.size > 20) {
    const oldestRunId = browserResultStore.keys().next().value;
    if (!oldestRunId) break;
    browserResultStore.delete(oldestRunId);
  }

  return NextResponse.json({ ok: true });
}
