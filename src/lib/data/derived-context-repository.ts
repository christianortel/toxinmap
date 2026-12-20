import { withExplorerDefaults } from "@/lib/data/adapters";
import type { ExplorerEntity, ExplorerLayerId } from "@/types/explorer";

type DerivedContextKind = "air" | "sentinel" | "reproductive";

type DerivedBucket = {
  members: ExplorerEntity[];
  weightedLongitude: number;
  weightedLatitude: number;
  weightTotal: number;
  locations: Map<string, number>;
  sourceIds: Set<string>;
  relatedCaseStudyIds: Set<string>;
  chemicalHighlights: Map<string, number>;
  chemicalMarkers: Map<ExplorerEntity["chemicalMarkers"][number], number>;
  airCount: number;
  pfasCount: number;
  wastewaterCount: number;
  hazardCount: number;
  plasticsCount: number;
  petrochemicalCount: number;
  directSamplingCount: number;
  legalCount: number;
  reportedReleaseKg: number;
  yearStart: number;
  yearEnd: number;
  score: number;
};

const contextDefinitions: Record<
  DerivedContextKind,
  {
    layerId: ExplorerLayerId;
    gridDegrees: number;
    minimumMembers: number;
    limit: number;
  }
> = {
  air: {
    layerId: "air-toxics-regions",
    gridDegrees: 1.5,
    minimumMembers: 8,
    limit: 24,
  },
  sentinel: {
    layerId: "sentinel-species",
    gridDegrees: 2,
    minimumMembers: 3,
    limit: 10,
  },
  reproductive: {
    layerId: "reproductive-regions",
    gridDegrees: 1.5,
    minimumMembers: 4,
    limit: 8,
  },
};

function uniqueStrings(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

function readStatNumber(entity: ExplorerEntity, label: string) {
  const value = entity.sourceStats?.find((entry) => entry.label === label)?.value;
  const match = value?.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  const parsed = match ? Number(match[0]) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function increment<T>(map: Map<T, number>, key: T) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function isCandidate(kind: DerivedContextKind, entity: ExplorerEntity) {
  if (!Number.isFinite(entity.coordinates[0]) || !Number.isFinite(entity.coordinates[1])) {
    return false;
  }

  const airLinked =
    entity.signalFamilies.includes("air-toxics") ||
    entity.signalFamilies.includes("power-combustion") ||
    ["industrial-sites", "power-plants", "hazardous-sites"].includes(entity.layerId);
  const waterLinked =
    entity.tags.includes("downstream") ||
    entity.tags.includes("drinking-water") ||
    entity.signalFamilies.includes("wastewater") ||
    entity.signalFamilies.includes("pfas") ||
    entity.signalFamilies.includes("legacy-hazard");
  const reproductiveLinked =
    entity.chemicalMarkers.includes("pfas") ||
    entity.chemicalMarkers.includes("plasticizers") ||
    entity.chemicalMarkers.includes("pharmaceuticals") ||
    entity.chemicalMarkers.includes("wastewater-indicators") ||
    entity.chemicalMarkers.includes("petrochemical-volatiles");

  if (kind === "air") return airLinked;
  if (kind === "sentinel") {
    return (
      waterLinked &&
      ["pfas-sites", "wastewater-sites", "hazardous-sites", "legal-markers"].includes(
        entity.layerId,
      )
    );
  }
  return reproductiveLinked && (waterLinked || entity.signalFamilies.includes("petrochemical"));
}

function buildBuckets(kind: DerivedContextKind, entities: ExplorerEntity[]) {
  const definition = contextDefinitions[kind];
  const buckets = new Map<string, DerivedBucket>();

  for (const entity of entities) {
    if (!isCandidate(kind, entity)) continue;

    const [longitude, latitude] = entity.coordinates;
    const latitudeBucket = Math.round(latitude / definition.gridDegrees);
    const longitudeBucket = Math.round(longitude / definition.gridDegrees);
    const key = `${latitudeBucket}-${longitudeBucket}`;
    const airCount =
      entity.signalFamilies.includes("air-toxics") ||
      entity.signalFamilies.includes("power-combustion")
        ? 1
        : 0;
    const pfasCount =
      entity.signalFamilies.includes("pfas") || entity.chemicalMarkers.includes("pfas") ? 1 : 0;
    const wastewaterCount =
      entity.signalFamilies.includes("wastewater") ||
      entity.chemicalMarkers.includes("wastewater-indicators") ||
      entity.chemicalMarkers.includes("pharmaceuticals")
        ? 1
        : 0;
    const hazardCount =
      entity.signalFamilies.includes("legacy-hazard") ||
      entity.sourceIds.includes("epa-sems") ||
      entity.layerId === "hazardous-sites"
        ? 1
        : 0;
    const plasticsCount =
      entity.signalFamilies.includes("plastics") ||
      entity.chemicalMarkers.includes("plasticizers")
        ? 1
        : 0;
    const petrochemicalCount =
      entity.signalFamilies.includes("petrochemical") ||
      entity.chemicalMarkers.includes("petrochemical-volatiles")
        ? 1
        : 0;
    const directSamplingCount = entity.evidenceType === "Direct Measurement" ? 1 : 0;
    const legalCount =
      entity.sourceIds.includes("epa-echo") || entity.layerId === "legal-markers" ? 1 : 0;
    const reportedReleaseKg =
      readStatNumber(entity, "Release total") +
      readStatNumber(entity, "Reported air releases");
    const weight =
      1 +
      airCount * 5 +
      pfasCount * 8 +
      wastewaterCount * 6 +
      hazardCount * 5 +
      plasticsCount * 5 +
      petrochemicalCount * 4 +
      directSamplingCount * 5 +
      legalCount * 2 +
      Math.log10(reportedReleaseKg + 10) * 2;
    const score =
      weight * 10 +
      directSamplingCount * 20 +
      Math.log10(reportedReleaseKg + 10) * 15;
    const bucket = buckets.get(key) ?? {
      members: [],
      weightedLongitude: 0,
      weightedLatitude: 0,
      weightTotal: 0,
      locations: new Map<string, number>(),
      sourceIds: new Set<string>(),
      relatedCaseStudyIds: new Set<string>(),
      chemicalHighlights: new Map<string, number>(),
      chemicalMarkers: new Map<ExplorerEntity["chemicalMarkers"][number], number>(),
      airCount: 0,
      pfasCount: 0,
      wastewaterCount: 0,
      hazardCount: 0,
      plasticsCount: 0,
      petrochemicalCount: 0,
      directSamplingCount: 0,
      legalCount: 0,
      reportedReleaseKg: 0,
      yearStart: entity.yearStart,
      yearEnd: entity.yearEnd,
      score: 0,
    };

    bucket.members.push(entity);
    bucket.weightedLongitude += longitude * weight;
    bucket.weightedLatitude += latitude * weight;
    bucket.weightTotal += weight;
    increment(bucket.locations, entity.locationLabel);
    bucket.airCount += airCount;
    bucket.pfasCount += pfasCount;
    bucket.wastewaterCount += wastewaterCount;
    bucket.hazardCount += hazardCount;
    bucket.plasticsCount += plasticsCount;
    bucket.petrochemicalCount += petrochemicalCount;
    bucket.directSamplingCount += directSamplingCount;
    bucket.legalCount += legalCount;
    bucket.reportedReleaseKg += reportedReleaseKg;
    bucket.yearStart = Math.min(bucket.yearStart, entity.yearStart);
    bucket.yearEnd = Math.max(bucket.yearEnd, entity.yearEnd);
    bucket.score += score;

    for (const sourceId of entity.sourceIds) bucket.sourceIds.add(sourceId);
    for (const caseStudyId of entity.relatedCaseStudyIds) {
      bucket.relatedCaseStudyIds.add(caseStudyId);
    }
    for (const highlight of entity.chemicalHighlights) {
      increment(bucket.chemicalHighlights, highlight);
    }
    for (const marker of entity.chemicalMarkers) {
      increment(bucket.chemicalMarkers, marker);
    }

    buckets.set(key, bucket);
  }

  return buckets;
}

function meetsThreshold(kind: DerivedContextKind, bucket: DerivedBucket) {
  if (bucket.members.length < contextDefinitions[kind].minimumMembers) return false;
  if (kind === "air") return bucket.airCount >= 3;
  if (kind === "sentinel") {
    return (
      bucket.directSamplingCount >= 1 &&
      bucket.pfasCount + bucket.wastewaterCount + bucket.hazardCount >= 3
    );
  }
  return (
    bucket.directSamplingCount >= 1 &&
    bucket.pfasCount +
      bucket.wastewaterCount +
      bucket.plasticsCount +
      bucket.petrochemicalCount >=
      3
  );
}

function buildDerivedEntity(
  kind: DerivedContextKind,
  key: string,
  bucket: DerivedBucket,
): ExplorerEntity {
  const locationLabel =
    Array.from(bucket.locations.entries()).sort(
      (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
    )[0]?.[0] ?? "United States";
  const coordinates: [number, number] = [
    bucket.weightedLongitude / Math.max(bucket.weightTotal, 1),
    bucket.weightedLatitude / Math.max(bucket.weightTotal, 1),
  ];
  const topMarkers = Array.from(bucket.chemicalMarkers.entries())
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 3)
    .map(([marker]) => marker);
  const topHighlights = Array.from(bucket.chemicalHighlights.entries())
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 4)
    .map(([highlight]) => highlight);
  const common = {
    geometryType: "region" as const,
    coordinates,
    locationLabel,
    yearStart: bucket.yearStart,
    yearEnd: bucket.yearEnd,
    dateLabel: `${bucket.yearStart}-${bucket.yearEnd}`,
    chemicalMarkers: topMarkers,
    chemicalHighlights: topHighlights,
    sourceIds: Array.from(bucket.sourceIds),
    relatedCaseStudyIds: Array.from(bucket.relatedCaseStudyIds).slice(0, 4),
  };

  if (kind === "air") {
    return withExplorerDefaults({
      ...common,
      id: `air-hotspot-${key}`,
      radiusKm: 135,
      layerGroup: "emerging",
      layerId: "air-toxics-regions",
      category: "Modeled air-toxics context",
      subcategory: "View-derived facility burden region",
      title: `${locationLabel} modeled air-toxics region`,
      summary: `Screening-level region generated from ${bucket.members.length} nearby mapped records, including ${bucket.airCount} air-linked signals and ${Math.round(bucket.reportedReleaseKg).toLocaleString()} kg of reported release context.`,
      whyThisAppears:
        "This region is generated for the current view from clustered facility, release, and regulatory records. It is not a measured neighborhood exposure surface.",
      evidenceType: "Screening Signal",
      confidenceLevel: bucket.airCount >= 8 && bucket.legalCount > 0 ? "High" : "Moderate",
      tags: uniqueStrings([
        "community-pressure",
        bucket.legalCount ? "litigation" : null,
      ]) as ExplorerEntity["tags"],
      signalFamilies: uniqueStrings([
        "air-toxics",
        bucket.petrochemicalCount ? "petrochemical" : null,
        bucket.legalCount ? "legal-pressure" : null,
      ]) as ExplorerEntity["signalFamilies"],
      officialSignals: [
        `${bucket.airCount} air-linked mapped records contribute to this region.`,
        `${Math.round(bucket.reportedReleaseKg).toLocaleString()} kg of reported release context is represented.`,
      ],
      emergingConcerns: [
        "This is a screening synthesis, not a local dose, risk score, or causal health finding.",
      ],
      wildlifeSentinelContext: [],
      reproductiveHealthContext: [],
      legalHistoricalContext: bucket.legalCount
        ? [`${bucket.legalCount} regulatory or legal-context records overlap this region.`]
        : [],
      uncertaintyNote:
        "Generated from the records available in the current view; source coverage and reporting years vary.",
      sourceStats: [
        { label: "Air-linked records", value: String(bucket.airCount) },
        {
          label: "Reported air releases",
          value: `${Math.round(bucket.reportedReleaseKg).toLocaleString()} kg`,
        },
        { label: "Legal overlap", value: String(bucket.legalCount) },
        { label: "Contributing records", value: String(bucket.members.length) },
      ],
    });
  }

  if (kind === "sentinel") {
    return withExplorerDefaults({
      ...common,
      id: `sentinel-region-${key}`,
      radiusKm: 125,
      layerGroup: "wildlife",
      layerId: "sentinel-species",
      category: "Ecological warning context",
      subcategory: "View-derived ecological context region",
      title: `${locationLabel} ecological warning context`,
      sourceIds: uniqueStrings([
        ...common.sourceIds,
        "literature-sentinel",
        "usgs-hydrography",
      ]),
      summary: `Literature-framed ecological context generated from ${bucket.members.length} nearby water, PFAS, hazard, and direct-sampling records.`,
      whyThisAppears:
        "This regional context helps readers find overlapping ecosystem stress pathways without presenting generated areas as wildlife observations.",
      evidenceType: "Literature Evidence",
      confidenceLevel: bucket.directSamplingCount >= 2 ? "Moderate" : "Low",
      tags: uniqueStrings([
        "wildlife-anomaly",
        "downstream",
        bucket.legalCount ? "community-pressure" : null,
      ]) as ExplorerEntity["tags"],
      signalFamilies: uniqueStrings([
        "wildlife-sentinel",
        bucket.pfasCount ? "pfas" : null,
        bucket.wastewaterCount ? "wastewater" : null,
        bucket.hazardCount ? "legacy-hazard" : null,
      ]) as ExplorerEntity["signalFamilies"],
      officialSignals: [
        `${bucket.directSamplingCount} direct-sampling records contribute to this context.`,
        `${bucket.pfasCount} PFAS-linked and ${bucket.wastewaterCount} wastewater-linked records overlap.`,
      ],
      emergingConcerns: [
        "Ecological literature and source coverage vary by species, place, and study method.",
      ],
      wildlifeSentinelContext: [
        "This is literature-backed wildlife sentinel context, not a species census, mortality feed, or proof of ecological harm.",
      ],
      reproductiveHealthContext: [],
      legalHistoricalContext: [],
      uncertaintyNote:
        "This per-view ecological-warning lens is generated from mapped environmental records and literature framing, not a direct wildlife count or evidence of human harm.",
      sourceStats: [
        { label: "PFAS-linked records", value: String(bucket.pfasCount) },
        { label: "Wastewater-linked records", value: String(bucket.wastewaterCount) },
        { label: "Hazard-linked records", value: String(bucket.hazardCount) },
        { label: "Direct-sampling records", value: String(bucket.directSamplingCount) },
        { label: "Contributing records", value: String(bucket.members.length) },
      ],
    });
  }

  return withExplorerDefaults({
    ...common,
    id: `reproductive-region-${key}`,
    radiusKm: 160,
    layerGroup: "reproductive",
    layerId: "reproductive-regions",
    category: "Endocrine pathway context",
    subcategory: "View-derived literature region",
    title: `${locationLabel} endocrine pathway context`,
    sourceIds: uniqueStrings([
      ...common.sourceIds,
      "plastic-health-map-paper",
      bucket.plasticsCount ? "ipen-plastic-map" : null,
    ]),
    summary: `Literature-context region generated from ${bucket.members.length} nearby PFAS, wastewater, plastics, and petrochemical records.`,
    whyThisAppears:
      "This view connects mapped chemical systems to reproductive and endocrine literature without presenting a local health outcome.",
    evidenceType: "Literature Evidence",
    confidenceLevel:
      bucket.directSamplingCount >= 2 && bucket.pfasCount + bucket.plasticsCount > 1
        ? "High"
        : "Moderate",
    tags: uniqueStrings([
      "fertility-context",
      bucket.wastewaterCount ? "downstream" : null,
      bucket.pfasCount ? "drinking-water" : null,
    ]) as ExplorerEntity["tags"],
    signalFamilies: uniqueStrings([
      "reproductive-context",
      bucket.pfasCount ? "pfas" : null,
      bucket.wastewaterCount ? "wastewater" : null,
      bucket.petrochemicalCount ? "petrochemical" : null,
      bucket.plasticsCount ? "plastics" : null,
    ]) as ExplorerEntity["signalFamilies"],
    officialSignals: [
      `${bucket.directSamplingCount} direct-sampling records contribute to this context.`,
      `${bucket.pfasCount} PFAS-linked and ${bucket.wastewaterCount} wastewater-linked records overlap.`,
    ],
    emergingConcerns: [
      "Chemical-system overlap is shown as research context, not as a measured reproductive outcome.",
    ],
    wildlifeSentinelContext: [],
    reproductiveHealthContext: [
      "This region is literature-backed reproductive and endocrine context, not a diagnosis, infertility estimate, or causal claim.",
    ],
    legalHistoricalContext: [],
    uncertaintyNote:
      "This per-view synthesis inherits uneven source coverage and is not proof of local reproductive harm or a direct measured human outcome.",
    sourceStats: [
      { label: "PFAS-linked records", value: String(bucket.pfasCount) },
      { label: "Wastewater-linked records", value: String(bucket.wastewaterCount) },
      { label: "Plastic-associated records", value: String(bucket.plasticsCount) },
      { label: "Direct-sampling records", value: String(bucket.directSamplingCount) },
      { label: "Contributing records", value: String(bucket.members.length) },
    ],
  });
}

function buildDerivedContextKind(kind: DerivedContextKind, entities: ExplorerEntity[]) {
  const definition = contextDefinitions[kind];
  return Array.from(buildBuckets(kind, entities).entries())
    .filter(([, bucket]) => meetsThreshold(kind, bucket))
    .sort((left, right) => right[1].score - left[1].score)
    .slice(0, definition.limit)
    .map(([key, bucket]) => buildDerivedEntity(kind, key, bucket));
}

export function buildDerivedContextEntitiesFromBaseEntities(
  baseEntities: ExplorerEntity[],
  layerIds: ExplorerLayerId[],
) {
  const requested = new Set(layerIds);
  const derived: ExplorerEntity[] = [];
  const airEntities =
    requested.has("air-toxics-regions") || requested.has("reproductive-regions")
      ? buildDerivedContextKind("air", baseEntities)
      : [];

  if (requested.has("air-toxics-regions")) derived.push(...airEntities);
  if (requested.has("sentinel-species")) {
    derived.push(...buildDerivedContextKind("sentinel", baseEntities));
  }
  if (requested.has("reproductive-regions")) {
    derived.push(...buildDerivedContextKind("reproductive", [...baseEntities, ...airEntities]));
  }

  return Array.from(new Map(derived.map((entity) => [entity.id, entity])).values());
}

export function buildDerivedContextEntityById(
  baseEntities: ExplorerEntity[],
  layerId: ExplorerLayerId,
  entityId: string,
) {
  const kind: DerivedContextKind | null =
    layerId === "air-toxics-regions"
      ? "air"
      : layerId === "sentinel-species"
        ? "sentinel"
        : layerId === "reproductive-regions"
          ? "reproductive"
          : null;
  if (!kind) return null;

  const prefix =
    kind === "air"
      ? "air-hotspot-"
      : kind === "sentinel"
        ? "sentinel-region-"
        : "reproductive-region-";
  if (!entityId.startsWith(prefix)) return null;

  const sourceEntities =
    kind === "reproductive"
      ? [...baseEntities, ...buildDerivedContextKind("air", baseEntities)]
      : baseEntities;
  const key = entityId.slice(prefix.length);
  const bucket = buildBuckets(kind, sourceEntities).get(key);
  if (!bucket || !meetsThreshold(kind, bucket)) return null;
  return buildDerivedEntity(kind, key, bucket);
}
