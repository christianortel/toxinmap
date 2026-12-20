import { NextResponse } from "next/server";
import {
  getDefaultHomeMapEntitiesSearchParams,
  getMapEntitiesCacheKey,
  readPersistentMapEntitiesCache,
} from "@/lib/data/map-entities-cache";
import { isCloudflareRequest } from "@/db/client";
import { getVisibleMapEntities } from "@/lib/data/repository";
import { parseMapEntitiesQuery } from "@/lib/data/query-params";
import { layerRegistry } from "@/lib/map/layer-registry";
import { normalizeMapEntitiesSpatialQuery } from "@/lib/map/spatial-query";
import type { ExplorerLayerGroup, ExplorerVisibleEntity } from "@/types/explorer";

const defaultGroups: ExplorerLayerGroup[] = ["official", "emerging", "legal"];
const mapEntitiesCacheTtlMs = 300_000;

type MapEntitiesRouteCache = typeof globalThis & {
  __toxinmapMapEntitiesCache?: Map<
    string,
    {
      loadedAt: number;
      value?: ExplorerVisibleEntity[];
      pending?: Promise<ExplorerVisibleEntity[]>;
    }
  >;
};

function getMapEntitiesRouteCache() {
  const cache = globalThis as MapEntitiesRouteCache;
  if (!cache.__toxinmapMapEntitiesCache) {
    cache.__toxinmapMapEntitiesCache = new Map();
  }

  return cache.__toxinmapMapEntitiesCache;
}

function jsonResponse(value: ExplorerVisibleEntity[]) {
  return NextResponse.json(value, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
    },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = normalizeMapEntitiesSpatialQuery(
    parseMapEntitiesQuery(searchParams),
  );
  const cacheKey = getMapEntitiesCacheKey(query, {
    groups: defaultGroups,
    layers: layerRegistry.map((layer) => layer.id),
  });
  const cache = getMapEntitiesRouteCache();
  const isCloudflare = isCloudflareRequest();
  const now = Date.now();
  const cached = cache.get(cacheKey);

  if (cached?.value && now - cached.loadedAt <= mapEntitiesCacheTtlMs) {
    return jsonResponse(cached.value);
  }

  if (!isCloudflare && !cached) {
    const defaultHomeQuery = normalizeMapEntitiesSpatialQuery(
      parseMapEntitiesQuery(getDefaultHomeMapEntitiesSearchParams()),
    );
    const defaultHomeCacheKey = getMapEntitiesCacheKey(defaultHomeQuery, {
      groups: defaultGroups,
      layers: layerRegistry.map((layer) => layer.id),
    });
    if (cacheKey === defaultHomeCacheKey) {
      const persistedHomeAtlas =
        await readPersistentMapEntitiesCache(defaultHomeCacheKey);
      if (persistedHomeAtlas) {
        cache.set(cacheKey, {
          loadedAt: now,
          value: persistedHomeAtlas,
        });
        return jsonResponse(persistedHomeAtlas);
      }
    }
  }

  if (!isCloudflare && cached?.pending) {
    return jsonResponse(await cached.pending);
  }

  const pending = (async () => {
    return getVisibleMapEntities(query);
  })();

  if (!isCloudflare) {
    cache.set(cacheKey, {
      loadedAt: now,
      pending,
    });
  }

  try {
    const visibleEntities = await pending;
    cache.set(cacheKey, {
      loadedAt: Date.now(),
      value: visibleEntities,
    });
    if (cache.size > 64) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    return jsonResponse(visibleEntities);
  } catch (error) {
    cache.delete(cacheKey);
    throw error;
  }
}
