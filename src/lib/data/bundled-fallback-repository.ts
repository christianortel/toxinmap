import { snapshotRecord } from "./snapshot-reader";
import type { ExplorerEntity, ExplorerLayerId } from "@/types/explorer";

/**
 * The web runtime deliberately excludes the multi-hundred-megabyte ETL worktree.
 * These hooks disable full-table file scans in the database adapter. Without
 * PostGIS, the repository uses spatially indexed snapshot reads instead.
 */
export async function getEtlFileEntitiesForLayers(
  _layerIds: ExplorerLayerId[],
) {
  void _layerIds;
  return [] as ExplorerEntity[];
}

export async function getEtlFileEntities() {
  return [] as ExplorerEntity[];
}

export async function getEtlFileIndustrialReleaseRecords(entityId: string) {
  return (await snapshotRecord(entityId))?.releases ?? [];
}
