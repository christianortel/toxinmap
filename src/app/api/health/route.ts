import { NextResponse } from "next/server";
import { getRepositoryHealth } from "@/lib/data/repository";

export async function GET() {
  const repositoryHealth = await getRepositoryHealth().catch(() => null);
  if (!repositoryHealth) {
    return NextResponse.json(
      { ok: false, status: "unavailable", checkedAt: new Date().toISOString() },
      { status: 503 },
    );
  }
  const counts = repositoryHealth.indexedCounts;
  const layerCounts = [
    { id: "industrial-sites", entityCount: counts.industrialSites },
    { id: "power-plants", entityCount: counts.powerPlants },
    { id: "hazardous-sites", entityCount: counts.hazardousSites },
    { id: "pfas-sites", entityCount: counts.pfasSites },
    { id: "wastewater-sites", entityCount: counts.wastewaterSites },
    { id: "legal-markers", entityCount: counts.legalMarkers },
    {
      id: "air-toxics-regions",
      entityCount:
        repositoryHealth.derivedLayerStatus.airToxicsRegions.databaseRows,
    },
    {
      id: "reproductive-regions",
      entityCount:
        repositoryHealth.derivedLayerStatus.reproductiveRegions.databaseRows,
    },
    {
      id: "sentinel-species",
      entityCount: repositoryHealth.derivedLayerStatus.sentinelSpecies.etlRows,
    },
  ];
  const totalEntityCount = layerCounts.reduce(
    (sum, layer) => sum + layer.entityCount,
    0,
  );
  const ready =
    (repositoryHealth.dataMode === "snapshot" ||
      (repositoryHealth.databaseConfigured &&
        repositoryHealth.sourceRegistrySeeded)) &&
    counts.industrialSites > 0 &&
    counts.pfasSites > 0 &&
    counts.wastewaterSites > 0;

  return NextResponse.json(
    {
      ok: ready,
      status: ready ? "ready" : "degraded",
      checkedAt: new Date().toISOString(),
      totalEntities: totalEntityCount,
      repository: repositoryHealth,
      layers: {
        totalLayers: layerCounts.length,
        totalEntities: totalEntityCount,
        counts: layerCounts,
      },
    },
    { status: ready || process.env.NODE_ENV !== "production" ? 200 : 503 },
  );
}
