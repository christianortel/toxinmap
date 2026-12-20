import type {
  ExplorerEntity,
  ExplorerLayerId,
  ExplorerReleaseRecord,
} from "@/types/explorer";

/**
 * The web runtime deliberately excludes the multi-hundred-megabyte ETL worktree.
 * Database-backed records are the production source; the curated mock records
 * already imported by the repository are the small, transparent no-DB fallback.
 * Full ETL files remain available to standalone ingestion and QA scripts.
 */
export async function getEtlFileEntitiesForLayers(_layerIds: ExplorerLayerId[]) {
  void _layerIds;
  return [] as ExplorerEntity[];
}

export async function getEtlFileEntities() {
  return [] as ExplorerEntity[];
}

export async function getEtlFileIndustrialReleaseRecords(_entityId: string) {
  void _entityId;
  return [] as ExplorerReleaseRecord[];
}
