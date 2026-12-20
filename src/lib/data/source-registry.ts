import { mockSources } from "@/data/mock/sources";
import { layerGroupLabels } from "@/lib/data/evidence";
import type { LayerGroup } from "@/types/data";
import type {
  SourceImplementationRole,
  SourceProgramTier,
  SourceRegistryEntry,
  SourceType,
} from "@/types/sources";

export const sourceTypeDescriptions: Record<SourceType, string> = {
  "Federal Registry": "Operational government registry or administrative system.",
  "Federal Research": "Federal research or monitoring context, often incomplete by design.",
  "Academic Literature": "Published scientific literature or synthesized study context.",
  Journalism: "Editorial reporting, document review, and case-file synthesis.",
  "Global Statistical": "Population-scale statistical context with limited local specificity.",
  "Global Infrastructure": "Global infrastructure context rather than direct exposure measurement.",
  "Hydrology Framework": "Spatial hydrology or basin geometry used for downstream logic.",
};

export const sourceImplementationRoleLabels: Record<SourceImplementationRole, string> = {
  "primary-operational": "Primary operational source",
  "methodology-reference": "Methodology-derived reference",
  "reference-benchmark": "Reference and QA benchmark",
};

export const sourceImplementationRoleDescriptions: Record<SourceImplementationRole, string> = {
  "primary-operational":
    "This source has a direct-ingest path in toxinmap. Coverage still depends on the latest completed import and the geographic limits disclosed for each layer.",
  "methodology-reference":
    "This source shapes toxinmap behavior, categories, and layer logic, but toxinmap rebuilds the map from upstream official or citable datasets where possible.",
  "reference-benchmark":
    "This source is used to cross-check scope, coverage, taxonomy, and public readability rather than as a default ingest path.",
};

export const programTierOrder: SourceProgramTier[] = [
  "US V1 Core",
  "Literature / Editorial",
  "Global / V2 Planned",
];

const sourceIdToSlug = new Map(mockSources.map((source) => [source.id, source.slug]));
const sourceSlugToId = new Map(mockSources.map((source) => [source.slug, source.id]));
const legacySourceIdAliases = new Map([
  ["usgs-pfas", "usgs-pfas-tapwater"],
  ["atsdr-pfas", "atsdr-pfas-sites"],
]);

/** Resolve the public source identifier used by entities to the persisted registry slug. */
export function getSourceRegistrySlug(sourceIdOrSlug: string) {
  const canonicalId = legacySourceIdAliases.get(sourceIdOrSlug) ?? sourceIdOrSlug;
  return sourceIdToSlug.get(canonicalId) ?? canonicalId;
}

/** Resolve a persisted registry slug back to the canonical public source identifier. */
export function getCanonicalSourceId(sourceIdOrSlug: string) {
  return (
    legacySourceIdAliases.get(sourceIdOrSlug) ??
    sourceSlugToId.get(sourceIdOrSlug) ??
    sourceIdOrSlug
  );
}

export function getSourceMap() {
  return Object.fromEntries(mockSources.map((source) => [source.id, source]));
}

export function getSourcesGroupedByTier(entries: SourceRegistryEntry[]) {
  return programTierOrder
    .map((tier) => ({
      tier,
      title:
        tier === "US V1 Core"
          ? "U.S. operational and core sources"
          : tier === "Literature / Editorial"
            ? "Literature and editorial scaffolding"
            : "Global and V2 placeholders",
      description:
        tier === "US V1 Core"
          ? "Primary U.S. source families used by current direct-ingest paths or retained as explicitly labeled coverage dependencies."
          : tier === "Literature / Editorial"
            ? "Carefully labeled context layers where formal public spatial coverage is incomplete."
            : "Future-facing structures kept visible so the data model can scale without redesign.",
      entries: entries.filter((entry) => entry.programTier === tier),
    }))
    .filter((group) => group.entries.length > 0);
}

export function getSourceLayerGroupSummary(entry: SourceRegistryEntry) {
  return entry.layerGroups.map((group) => layerGroupLabels[group]).join(", ");
}

export function getSourcesForLayerGroup(entries: SourceRegistryEntry[], layerGroup: LayerGroup) {
  return entries.filter((entry) => entry.layerGroups.includes(layerGroup));
}
