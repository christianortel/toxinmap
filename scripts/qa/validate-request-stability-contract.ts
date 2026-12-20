export {};

import { fetchJson } from "@/lib/api";
import { getMapEntitiesCacheKey } from "@/lib/data/map-entities-cache-key";
import { parseMapEntitiesQuery } from "@/lib/data/query-params";
import {
  getQuantizedMapCenterSearchParams,
  normalizeMapEntitiesSpatialQuery,
  quantizeMapCenterCoordinate,
} from "@/lib/map/spatial-query";

function expectEqual<T>(actual: T, expected: T, context: string) {
  if (actual !== expected) {
    throw new Error(
      `${context}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`,
    );
  }
}

function expect(condition: unknown, context: string): asserts condition {
  if (!condition) {
    throw new Error(context);
  }
}

async function validateAbortSignalForwarding() {
  const originalFetch = globalThis.fetch;
  const controller = new AbortController();
  let capturedSignal: AbortSignal | null | undefined;
  let capturedHeader: string | null = null;

  try {
    globalThis.fetch = (async (_input, init) => {
      capturedSignal = init?.signal;
      capturedHeader = new Headers(init?.headers).get("x-request-contract");
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    const payload = await fetchJson<{ ok: boolean }>("/api/contract", {
      signal: controller.signal,
      headers: { "x-request-contract": "forwarded" },
    });

    expectEqual(payload.ok, true, "fetchJson JSON parsing");
    expectEqual(
      capturedSignal,
      controller.signal,
      "fetchJson AbortSignal forwarding",
    );
    expectEqual(
      capturedHeader,
      "forwarded",
      "fetchJson RequestInit forwarding",
    );

    const abortedController = new AbortController();
    abortedController.abort();
    globalThis.fetch = (async (_input, init) => {
      if (init?.signal?.aborted) {
        throw new DOMException("The operation was aborted.", "AbortError");
      }

      return new Response("{}");
    }) as typeof fetch;

    let abortName: string | null = null;
    try {
      await fetchJson("/api/contract", {
        signal: abortedController.signal,
      });
    } catch (error) {
      abortName = error instanceof Error ? error.name : null;
    }

    expectEqual(
      abortName,
      "AbortError",
      "fetchJson abort error preservation",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function main() {
  const defaults = {
    groups: ["official", "emerging", "legal"] as const,
    layers: [
      "industrial-sites",
      "pfas-sites",
      "wastewater-sites",
    ] as const,
  };
  const sharedParams = {
    year: "2026",
    cameraBand: "regional",
    groups: defaults.groups.join(","),
    layers: defaults.layers.join(","),
  };
  const leftQuery = parseMapEntitiesQuery(
    new URLSearchParams({
      ...sharedParams,
      centerLat: "34.9800001",
      centerLng: "-78.8799999",
    }),
  );
  const rightQuery = parseMapEntitiesQuery(
    new URLSearchParams({
      ...sharedParams,
      centerLat: "34.9799999",
      centerLng: "-78.8800001",
    }),
  );
  const movedQuery = parseMapEntitiesQuery(
    new URLSearchParams({
      ...sharedParams,
      centerLat: "35.11",
      centerLng: "-78.88",
    }),
  );

  const leftNormalized = normalizeMapEntitiesSpatialQuery(leftQuery);
  const rightNormalized = normalizeMapEntitiesSpatialQuery(rightQuery);
  expectEqual(
    leftNormalized.centerLat,
    35,
    "regional latitude quantization",
  );
  expectEqual(
    leftNormalized.centerLng,
    -78.9,
    "regional longitude quantization",
  );
  expectEqual(
    leftNormalized.centerLat,
    rightNormalized.centerLat,
    "equivalent regional latitude buckets",
  );
  expectEqual(
    leftNormalized.centerLng,
    rightNormalized.centerLng,
    "equivalent regional longitude buckets",
  );

  const leftKey = getMapEntitiesCacheKey(leftQuery, {
    groups: [...defaults.groups],
    layers: [...defaults.layers],
  });
  const rightKey = getMapEntitiesCacheKey(rightQuery, {
    groups: [...defaults.groups],
    layers: [...defaults.layers],
  });
  const movedKey = getMapEntitiesCacheKey(movedQuery, {
    groups: [...defaults.groups],
    layers: [...defaults.layers],
  });
  expectEqual(leftKey, rightKey, "equivalent spatial cache keys");
  expect(
    leftKey !== movedKey,
    "A materially moved regional center must receive a different cache key.",
  );

  const mapParams = getQuantizedMapCenterSearchParams({
    cameraBand: "regional",
    centerLat: 34.9800001,
    centerLng: -78.8799999,
  });
  expectEqual(mapParams.centerLat, "35", "canonical latitude URL param");
  expectEqual(mapParams.centerLng, "-78.9", "canonical longitude URL param");

  const nationalLeftQuery = parseMapEntitiesQuery(
    new URLSearchParams({
      ...sharedParams,
      cameraBand: "national",
      centerLat: "37.9",
      centerLng: "-96.2",
    }),
  );
  const nationalRightQuery = parseMapEntitiesQuery(
    new URLSearchParams({
      ...sharedParams,
      cameraBand: "national",
      centerLat: "0",
      centerLng: "0",
    }),
  );
  const nationalLeftKey = getMapEntitiesCacheKey(nationalLeftQuery, {
    groups: [...defaults.groups],
    layers: [...defaults.layers],
  });
  const nationalRightKey = getMapEntitiesCacheKey(nationalRightQuery, {
    groups: [...defaults.groups],
    layers: [...defaults.layers],
  });
  expectEqual(
    nationalLeftKey,
    nationalRightKey,
    "national camera movement must not churn the data cache key",
  );
  const nationalParams = getQuantizedMapCenterSearchParams({
    cameraBand: "national",
    centerLat: 37.9,
    centerLng: -96.2,
  });
  expectEqual(
    nationalParams.centerLat,
    "0",
    "national latitude request center canonicalization",
  );
  expectEqual(
    nationalParams.centerLng,
    "0",
    "national longitude request center canonicalization",
  );

  expectEqual(
    quantizeMapCenterCoordinate(-0.0001, "regional"),
    0,
    "negative-zero normalization",
  );
  expectEqual(
    quantizeMapCenterCoordinate(90, "local"),
    90,
    "north latitude boundary preservation",
  );
  expectEqual(
    quantizeMapCenterCoordinate(-90, "local"),
    -90,
    "south latitude boundary preservation",
  );
  expectEqual(
    quantizeMapCenterCoordinate(180, "national"),
    180,
    "east longitude boundary preservation",
  );
  expectEqual(
    quantizeMapCenterCoordinate(-180, "national"),
    -180,
    "west longitude boundary preservation",
  );
  expectEqual(
    quantizeMapCenterCoordinate(34.9849, "local"),
    34.98,
    "local precision preservation",
  );
  expectEqual(
    quantizeMapCenterCoordinate(34.9851, "local"),
    34.99,
    "local bucket transition",
  );

  await validateAbortSignalForwarding();

  console.log("PASS request stability contract validation");
  console.log(
    JSON.stringify(
      {
        regional: {
          normalized: {
            centerLat: leftNormalized.centerLat,
            centerLng: leftNormalized.centerLng,
          },
          stableCacheKey: leftKey === rightKey,
          movedCacheKeyChanges: leftKey !== movedKey,
          searchParams: mapParams,
        },
        national: {
          cameraIndependentCacheKey: nationalLeftKey === nationalRightKey,
          searchParams: nationalParams,
        },
        local: {
          decimalPlaces: 2,
          lowerBucket: quantizeMapCenterCoordinate(34.9849, "local"),
          upperBucket: quantizeMapCenterCoordinate(34.9851, "local"),
        },
        abortSignal: "forwarded and preserved",
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("FAIL request stability contract validation");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
