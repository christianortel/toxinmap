import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Database,
  Factory,
  FlaskConical,
  Leaf,
  Microscope,
  Scale,
  ShieldAlert,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { SectionIntro } from "@/components/section-intro";
import { getRepositoryHealth } from "@/lib/data/repository";
import { layerRegistry } from "@/lib/map/layer-registry";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Coverage",
  description:
    "A live, source-aware inventory of the records currently indexed by toxinmap.com, the context generated per map view, and the limits users should keep visible.",
  alternates: {
    canonical: "/coverage",
  },
};

type InventoryItem = {
  id: string;
  label: string;
  count: number;
  icon: LucideIcon;
  accent: string;
  description: string;
  limitation: string;
};

function formatCount(count: number, isVerified: boolean) {
  return isVerified ? count.toLocaleString("en-US") : "Unavailable";
}

export default async function CoveragePage() {
  const health = await getRepositoryHealth();
  const counts = health.databaseCoreCounts;
  const coverageReady =
    health.databaseConfigured &&
    health.sourceRegistrySeeded &&
    counts.industrialSites > 0 &&
    counts.pfasSites > 0 &&
    counts.wastewaterSites > 0;

  const inventory: InventoryItem[] = [
    {
      id: "industrial-sites",
      label: "Industrial facility points",
      count: counts.industrialSites,
      icon: Factory,
      accent: "var(--accent-industrial)",
      description:
        "Finite, mappable facility records in the current industrial index, including source-linked release context where available.",
      limitation:
        "A facility record does not by itself establish a violation, current contamination, or personal exposure.",
    },
    {
      id: "pfas-sites",
      label: "PFAS-related points",
      count: counts.pfasSites,
      icon: FlaskConical,
      accent: "var(--accent-water)",
      description:
        "Finite locations from the PFAS sampling and documented-site inputs currently loaded into the repository.",
      limitation:
        "PFAS monitoring is incomplete. No nearby point should be read as proof that PFAS is absent.",
    },
    {
      id: "wastewater-sites",
      label: "Wastewater pathway points",
      count: counts.wastewaterSites,
      icon: Waves,
      accent: "var(--accent-wastewater)",
      description:
        "Finite outfall and wastewater-site locations used to inspect permits, discharges, and potential downstream pathways.",
      limitation:
        "These records show infrastructure or pathway context, not a confirmed contaminant detection or health outcome.",
    },
    {
      id: "power-plants",
      label: "Power plant points",
      count: counts.powerPlants,
      icon: Zap,
      accent: "var(--accent-power)",
      description:
        "Finite power-infrastructure locations used as official facility context in the atlas.",
      limitation:
        "Presence in this layer does not indicate a current exceedance, violation, or measured exposure.",
    },
    {
      id: "hazardous-sites",
      label: "Hazardous and cleanup sites",
      count: counts.hazardousSites,
      icon: ShieldAlert,
      accent: "var(--accent-hazard)",
      description:
        "Finite mapped centroids from the hazardous and legacy-cleanup records currently indexed.",
      limitation:
        "A centroid simplifies a site footprint and should not be treated as a parcel-level boundary or exposure radius.",
    },
    {
      id: "legal-markers",
      label: "Mapped legal-context records",
      count: counts.legalMarkers,
      icon: Scale,
      accent: "var(--accent-legal)",
      description:
        "Distinct legal, compliance, and enforcement context records that resolve to a finite mapped facility location.",
      limitation:
        "These are proxy and regulatory records, not measurements of dose, causation, or individual health risk.",
    },
  ];

  const indexedRecordTotal = inventory.reduce((sum, item) => sum + item.count, 0);
  const checkedAt = new Date();
  const checkedAtLabel = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(checkedAt);
  const derivedLayers = [
    {
      id: "air-toxics-regions",
      title: "Air-toxics context",
      icon: Wind,
      accent: "#d08b5c",
      status: health.derivedLayerStatus.airToxicsRegions,
    },
    {
      id: "reproductive-regions",
      title: "Endocrine pathway context",
      icon: Microscope,
      accent: "var(--accent-bio-soft)",
      status: health.derivedLayerStatus.reproductiveRegions,
    },
    {
      id: "sentinel-species",
      title: "Ecological warning context",
      icon: Leaf,
      accent: "var(--accent-bio)",
      status: health.derivedLayerStatus.sentinelSpecies,
    },
  ];

  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Coverage"
        title="What is indexed, what is derived, and where the map remains incomplete."
        body="This page reads the same repository health data that powers the atlas. Counted records, supporting rows, and view-generated context stay separate so a large inventory is never mistaken for complete monitoring or proof of exposure."
      />

      <section
        aria-labelledby="coverage-status-title"
        className="surface-panel mb-8 overflow-hidden"
      >
        <div className="grid gap-6 border-b border-white/8 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex items-start gap-4">
            <span
              className={`mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
                coverageReady
                  ? "border-[rgba(132,160,121,0.24)] bg-[rgba(112,132,105,0.14)] text-[#c7d8c0]"
                  : "border-[rgba(208,139,92,0.28)] bg-[rgba(208,139,92,0.12)] text-[#e3ad85]"
              }`}
            >
              <Database className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="eyebrow mb-2">Repository status</p>
              <h2 id="coverage-status-title" className="font-serif text-3xl tracking-[-0.05em] text-white">
                {coverageReady
                  ? "Live coverage inventory available"
                  : "Coverage inventory is not verified in this environment"}
              </h2>
              <p className="mt-3 max-w-3xl body-sm">
                {coverageReady
                  ? "The totals below were read from the active database at request time and passed the atlas readiness checks for industrial, PFAS, wastewater, and source-registry coverage."
                  : "The active database did not pass the atlas readiness contract. Counts are intentionally shown as unavailable—not zero—until the repository can be verified."}
              </p>
            </div>
          </div>
          <div className="surface-panel-soft min-w-[220px] p-4 lg:text-right">
            <p className="eyebrow mb-2">Checked at render</p>
            <time dateTime={checkedAt.toISOString()} className="text-sm text-white">
              {checkedAtLabel} UTC
            </time>
            <p className="mt-2 text-xs text-[var(--foreground-soft)]">
              Request-time repository check
            </p>
          </div>
        </div>

        <div className="grid gap-px bg-white/8 sm:grid-cols-2 xl:grid-cols-4">
          <div className="bg-[rgba(8,11,15,0.96)] p-5">
            <p className="eyebrow mb-3">Indexed map + context</p>
            <p className="font-serif text-4xl tracking-[-0.05em] text-white">
              {formatCount(indexedRecordTotal, coverageReady)}
            </p>
            <p className="mt-2 body-sm">Six counted layer families</p>
          </div>
          <div className="bg-[rgba(8,11,15,0.96)] p-5">
            <p className="eyebrow mb-3">Layer model</p>
            <p className="font-serif text-4xl tracking-[-0.05em] text-white">
              {layerRegistry.length}
            </p>
            <p className="mt-2 body-sm">Six indexed + three view-derived</p>
          </div>
          <div className="bg-[rgba(8,11,15,0.96)] p-5">
            <p className="eyebrow mb-3">Registered sources</p>
            <p className="font-serif text-4xl tracking-[-0.05em] text-white">
              {formatCount(counts.sourceRegistry, coverageReady)}
            </p>
            <p className="mt-2 body-sm">Provenance records in the active registry</p>
          </div>
          <div className="bg-[rgba(8,11,15,0.96)] p-5">
            <p className="eyebrow mb-3">Related release rows</p>
            <p className="font-serif text-4xl tracking-[-0.05em] text-white">
              {formatCount(counts.toxicReleaseRecords, coverageReady)}
            </p>
            <p className="mt-2 body-sm">Supporting records, excluded from the map total</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="indexed-coverage-title" className="mt-12">
        <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div>
            <p className="eyebrow mb-3">Counted inventory</p>
            <h2 id="indexed-coverage-title" className="font-serif text-4xl tracking-[-0.05em] text-white">
              Records with an explicit repository count.
            </h2>
          </div>
          <p className="body-md max-w-2xl">
            Location-based totals use finite, mappable coordinates where the repository health
            contract requires them. Counts describe indexed records, not unique people,
            properties, exposures, or confirmed contamination events.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {inventory.map((item) => {
            const Icon = item.icon;

            return (
              <article key={item.id} className="surface-panel p-5 md:p-6">
                <div className="flex items-start justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <span
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5"
                      style={{ color: item.accent }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <p className="text-sm text-white">{item.label}</p>
                      <p className="mt-2 body-sm">{item.description}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-serif text-3xl tracking-[-0.04em] text-white">
                      {formatCount(item.count, coverageReady)}
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      indexed
                    </p>
                  </div>
                </div>
                <div className="mt-5 rounded-[18px] border border-[rgba(208,139,92,0.16)] bg-[rgba(208,139,92,0.06)] px-4 py-3">
                  <p className="text-xs leading-5 text-[var(--foreground-muted)]">
                    <span className="font-semibold text-[#d7b093]">Read carefully:</span>{" "}
                    {item.limitation}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="surface-panel-soft mt-4 grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-6">
          <div>
            <p className="eyebrow mb-2">How the headline total works</p>
            <p className="body-sm max-w-4xl">
              {coverageReady ? (
                <>
                  The indexed total adds the six map and context families shown above. The{" "}
                  {counts.toxicReleaseRecords.toLocaleString("en-US")} related toxic-release rows
                  are supporting records and are not added again. The repository also contains{" "}
                  {counts.legalContextRecords.toLocaleString("en-US")} legal-context source rows;
                  only records resolving to a finite mapped facility location are counted as
                  legal markers.
                </>
              ) : (
                <>
                  Supporting-row totals remain hidden until repository readiness is verified. When
                  available, toxic-release rows are excluded from the headline total to prevent
                  double counting, and only legal-context records resolving to a finite mapped
                  facility location are counted as legal markers.
                </>
              )}
            </p>
          </div>
          <Link
            href="/api/health"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 text-sm text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            Machine-readable health
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="derived-coverage-title" className="mt-14">
        <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div>
            <p className="eyebrow mb-3">Generated per view</p>
            <h2 id="derived-coverage-title" className="font-serif text-4xl tracking-[-0.05em] text-white">
              Context layers without a fixed corpus count.
            </h2>
          </div>
          <p className="body-md max-w-2xl">
            These layers organize source-backed signals for the current map view. They are kept
            outside the indexed total because they are generated context—not persisted
            observations, outcome datasets, or species records.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {derivedLayers.map((layer) => {
            const Icon = layer.icon;
            const available =
              coverageReady && layer.status.preferredSource !== "none";

            return (
              <article key={layer.id} className="surface-panel p-6">
                <div className="flex items-center justify-between gap-4">
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5"
                    style={{ color: layer.accent }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.18em] ${
                      available
                        ? "border-[rgba(132,160,121,0.22)] bg-[rgba(112,132,105,0.12)] text-[#c7d8c0]"
                        : "border-white/10 bg-white/4 text-[var(--foreground-soft)]"
                    }`}
                  >
                    {available ? "Context available" : "No current inputs"}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-3xl tracking-[-0.05em] text-white">
                  {layer.title}
                </h3>
                <p className="mt-4 body-sm">{layer.status.note}</p>
                <p className="mt-5 text-[10px] uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                  No fixed corpus total claimed
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="coverage-limits-title" className="mt-14">
        <div className="surface-panel overflow-hidden">
          <div className="border-b border-white/8 p-6 md:p-8">
            <p className="eyebrow mb-3">Coverage limits</p>
            <h2 id="coverage-limits-title" className="font-serif text-4xl tracking-[-0.05em] text-white">
              Missingness is part of the evidence.
            </h2>
            <p className="mt-4 max-w-3xl body-md">
              toxinmap.com is a U.S.-first index of selected public and research sources. It is
              not a complete inventory of every contaminant, monitoring program, facility,
              exposure pathway, or community.
            </p>
          </div>
          <div className="grid gap-px bg-white/8 md:grid-cols-2 xl:grid-cols-3">
            {[
              {
                title: "Absence of a point is not evidence of safety",
                body: "Public monitoring, reporting, geocoding, and acquisition are uneven. Sparse coverage can reflect missing data rather than a clean environment.",
              },
              {
                title: "Record counts are not unique-place counts",
                body: "Multiple records can refer to one facility or geography, and different source families can overlap. Totals should not be added into a population or exposure estimate.",
              },
              {
                title: "PFAS coverage remains incomplete",
                body: "The index includes the PFAS inputs currently loaded, not every drinking-water system, private well, industrial investigation, or emerging PFAS dataset.",
              },
              {
                title: "Derived context is not direct measurement",
                body: "Air, reproductive, and ecological context layers help organize where source-backed signals overlap. They do not measure personal dose, human outcomes, or wildlife observations.",
              },
              {
                title: "Geometry and freshness vary by source",
                body: "Some records are precise points, others are centroids or facility anchors. Reporting periods and update cadence differ across agencies and datasets.",
              },
              {
                title: "Regulatory presence is not a verdict",
                body: "Facility, permit, enforcement, cleanup, and legal context must be read according to its source. A mapped record does not automatically establish wrongdoing or causation.",
              },
            ].map((item) => (
              <article key={item.title} className="bg-[rgba(8,11,15,0.96)] p-6">
                <p className="text-sm text-white">{item.title}</p>
                <p className="mt-3 body-sm">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <Link href="/" className="surface-panel-soft group p-5 transition hover:bg-white/7">
          <p className="eyebrow mb-3">Explore</p>
          <p className="flex items-center justify-between gap-4 text-white">
            Open the live atlas
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </p>
        </Link>
        <Link
          href="/sources"
          className="surface-panel-soft group p-5 transition hover:bg-white/7"
        >
          <p className="eyebrow mb-3">Provenance</p>
          <p className="flex items-center justify-between gap-4 text-white">
            Inspect every source
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </p>
        </Link>
        <Link
          href="/methodology"
          className="surface-panel-soft group p-5 transition hover:bg-white/7"
        >
          <p className="eyebrow mb-3">Interpretation</p>
          <p className="flex items-center justify-between gap-4 text-white">
            Read the methodology
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </p>
        </Link>
      </section>
    </div>
  );
}
