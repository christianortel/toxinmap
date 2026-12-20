import { NextResponse } from "next/server";

export function privateJson(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

// Keep typed searches and precise locations out of the request URL even on
// hosts that record URLs. Anonymous requests have a small, bounded body.
export async function privateQuery(
  request: Request,
  respond: (params: URLSearchParams) => Promise<Response>,
) {
  if (
    !request.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded")
  ) {
    return privateJson({ error: "Expected form data" }, 415);
  }
  const reader = request.body?.getReader();
  if (!reader) return privateJson({ error: "Missing input" }, 400);
  const data = new Uint8Array(4096);
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.byteLength > data.length - length) {
      await reader.cancel();
      return privateJson({ error: "Input too long" }, 413);
    }
    data.set(value, length);
    length += value.byteLength;
  }
  return respond(
    new URLSearchParams(new TextDecoder().decode(data.subarray(0, length))),
  );
}
