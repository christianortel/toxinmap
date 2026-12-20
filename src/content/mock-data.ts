import { mockCaseStudies } from "@/data/mock/case-studies";
import {
  featuredStats as methodologyFeaturedStats,
  methodologySections as methodologySectionRecords,
  timelineStops as methodologyTimelineStops,
  warningCategories as methodologyWarningCategories,
} from "@/data/mock/methodology";
import { mockSources } from "@/data/mock/sources";
import type {
  CaseStudyRecord,
  EvidenceType,
  FeaturedStat,
  MethodologySection,
  TimelineStop,
  WarningCategory,
} from "@/types/data";
import type { SourceRegistryEntry, SourceType } from "@/types/sources";

export type LayerGroup = WarningCategory["key"];
export type EvidenceKind = EvidenceType;
export type CaseStudy = CaseStudyRecord;
export type SourceRecord = SourceRegistryEntry;
export type { FeaturedStat, MethodologySection, TimelineStop, WarningCategory, SourceType };

export const warningCategories: WarningCategory[] = methodologyWarningCategories;
export const featuredStats: FeaturedStat[] = methodologyFeaturedStats;
export const caseStudies: CaseStudy[] = mockCaseStudies;
export const methodologySections: MethodologySection[] = methodologySectionRecords;
export const timelineStops: TimelineStop[] = methodologyTimelineStops;
export const sourceRegistry: SourceRecord[] = mockSources;

export const editorialBlocks = [
  {
    eyebrow: "The public-interest question",
    title: "What is near us, what may move, and what changed?",
    body:
      "ToxinMap brings facility records, water pathways, detections, reproductive research, legal history, and community concern into one source-aware view so people can investigate relationships that public systems rarely show together.",
  },
  {
    eyebrow: "Scientific caution",
    title: "Closeness is a reason to investigate—not proof of harm.",
    body:
      "Every layer preserves its evidence class, geographic resolution, uncertainty, and source. Proximity can guide better questions, but it cannot establish dose, diagnosis, responsibility, or causation.",
  },
];
