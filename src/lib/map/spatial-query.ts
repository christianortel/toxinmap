import type { ParsedMapEntitiesQuery } from "@/lib/data/query-params";
import type { ExplorerCameraBand } from "@/types/explorer";

const mapCenterDecimalPlaces: Readonly<Record<ExplorerCameraBand, number>> = {
  national: 1,
  regional: 1,
  local: 2,
};

type MapCenterInput = {
  cameraBand: ExplorerCameraBand;
  centerLat: number;
  centerLng: number;
};

function quantizeDecimal(value: number, decimalPlaces: number) {
  if (!Number.isFinite(value)) {
    return value;
  }

  const scale = 10 ** decimalPlaces;
  const scaledValue = value * scale;
  const roundingTolerance =
    Number.EPSILON * Math.max(1, Math.abs(scaledValue)) * 4;
  const roundedUnits =
    Math.sign(scaledValue) *
    Math.floor(Math.abs(scaledValue) + 0.5 + roundingTolerance);
  const roundedValue = roundedUnits / scale;

  return Object.is(roundedValue, -0) ? 0 : roundedValue;
}

export function quantizeMapCenterCoordinate(
  value: number,
  cameraBand: ExplorerCameraBand,
) {
  return quantizeDecimal(value, mapCenterDecimalPlaces[cameraBand]);
}

export function normalizeMapEntitiesSpatialQuery(
  query: ParsedMapEntitiesQuery,
): ParsedMapEntitiesQuery {
  if (query.cameraBand === "national") {
    return {
      ...query,
      centerLat: query.centerLat === undefined ? undefined : 0,
      centerLng: query.centerLng === undefined ? undefined : 0,
    };
  }

  return {
    ...query,
    centerLat:
      query.centerLat === undefined
        ? undefined
        : quantizeMapCenterCoordinate(query.centerLat, query.cameraBand),
    centerLng:
      query.centerLng === undefined
        ? undefined
        : quantizeMapCenterCoordinate(query.centerLng, query.cameraBand),
  };
}

export function getQuantizedMapCenterSearchParams({
  cameraBand,
  centerLat,
  centerLng,
}: MapCenterInput) {
  if (cameraBand === "national") {
    return {
      centerLat: "0",
      centerLng: "0",
    };
  }

  const quantizedLat = quantizeMapCenterCoordinate(centerLat, cameraBand);
  const quantizedLng = quantizeMapCenterCoordinate(centerLng, cameraBand);

  return {
    centerLat: String(quantizedLat),
    centerLng: String(quantizedLng),
  };
}
