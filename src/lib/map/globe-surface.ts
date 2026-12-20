export const REGIONAL_GLOBE_TILE_MAX_LEVEL = 6;
export const LOCAL_GLOBE_TILE_MAX_LEVEL = 8;

export type GlobeTileProviderId = "openstreetmap" | "maptiler" | "usgs";

export type GlobeTileProvider = {
  id: GlobeTileProviderId;
  label: string;
  attributionLabel: string;
  attributionUrl: string;
  isProductionConfigured: boolean;
  buildUrl: (x: number, y: number, level: number) => string;
};

function normalizeWrappedTileX(x: number, level: number) {
  const tileCount = 2 ** level;
  return ((x % tileCount) + tileCount) % tileCount;
}

function clampTileY(y: number, level: number) {
  const tileCount = 2 ** level;
  return Math.min(Math.max(y, 0), tileCount - 1);
}

function normalizeTileCoordinates(x: number, y: number, level: number) {
  const normalizedLevel = Math.max(0, Math.round(level));
  return {
    level: normalizedLevel,
    x: normalizeWrappedTileX(Math.round(x), normalizedLevel),
    y: clampTileY(Math.round(y), normalizedLevel),
  };
}

export function resolvePublicGlobeTileProvider({
  providerId = "openstreetmap",
  maptilerKey = "",
}: {
  providerId?: string;
  maptilerKey?: string;
} = {}): GlobeTileProvider {
  const normalizedProviderId = providerId.trim().toLowerCase();
  const normalizedMaptilerKey = maptilerKey.trim();

  if (normalizedProviderId === "usgs") {
    return {
      id: "usgs",
      label: "USGS imagery",
      attributionLabel: "USDA, USGS The National Map",
      attributionUrl:
        "https://www.usgs.gov/programs/national-geospatial-program/national-map",
      isProductionConfigured: true,
      buildUrl: (x, y, level) => {
        const tile = normalizeTileCoordinates(x, y, level);
        return (
          "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/" +
          tile.level +
          "/" +
          tile.y +
          "/" +
          tile.x
        );
      },
    };
  }
  if (normalizedProviderId === "maptiler" && normalizedMaptilerKey) {
    return {
      id: "maptiler",
      label: "MapTiler Streets",
      attributionLabel: "MapTiler & OpenStreetMap contributors",
      attributionUrl: "https://www.maptiler.com/copyright/",
      isProductionConfigured: true,
      buildUrl: (x, y, level) => {
        const tile = normalizeTileCoordinates(x, y, level);
        return `https://api.maptiler.com/maps/streets-v2/256/${tile.level}/${tile.x}/${tile.y}.png?key=${encodeURIComponent(normalizedMaptilerKey)}`;
      },
    };
  }

  return {
    id: "openstreetmap",
    label: "OpenStreetMap Standard",
    attributionLabel: "OpenStreetMap contributors",
    attributionUrl: "https://www.openstreetmap.org/copyright",
    isProductionConfigured: false,
    buildUrl: (x, y, level) => {
      const tile = normalizeTileCoordinates(x, y, level);
      return `https://tile.openstreetmap.org/${tile.level}/${tile.x}/${tile.y}.png`;
    },
  };
}

export const PUBLIC_GLOBE_TILE_PROVIDER = resolvePublicGlobeTileProvider({
  providerId:
    process.env.NEXT_PUBLIC_GLOBE_TILE_PROVIDER ||
    (process.env.NODE_ENV === "production" ? "usgs" : "openstreetmap"),
  maptilerKey: process.env.NEXT_PUBLIC_MAPTILER_KEY,
});

export function buildPublicGlobeTileUrl(x: number, y: number, level: number) {
  return PUBLIC_GLOBE_TILE_PROVIDER.buildUrl(x, y, level);
}
