import { closeDbConnection, getSql } from "@/db/client";

const TEMP_INDUSTRIAL_SLUG = "cache-refresh-industrial-temp";
const TEMP_FRS_ID = "CACHE-REFRESH-FRS-001";

function getBaseUrl() {
  return process.env.SMOKE_BASE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3000";
}

async function fetchTempEntityPresence(baseUrl: string) {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(
        `${baseUrl}/api/entities/${TEMP_INDUSTRIAL_SLUG}`,
        { cache: "no-store" },
      );
      if (response.status === 404) {
        return false;
      }
      if (response.ok) {
        return true;
      }

      throw new Error(
        `Expected entity detail to return 200 or 404, received ${response.status}.`,
      );
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, 1_000));
      }
    }
  }

  throw lastError ?? new Error("Failed to fetch the cache-refresh entity detail.");
}

async function cleanupTempRow() {
  const sqlClient = getSql();
  if (!sqlClient) {
    throw new Error("DATABASE_URL is required for cache-refresh validation.");
  }

  await sqlClient`
    delete from industrial_sites
    where slug = ${TEMP_INDUSTRIAL_SLUG}
  `;
}

async function insertTempRow() {
  const sqlClient = getSql();
  if (!sqlClient) {
    throw new Error("DATABASE_URL is required for cache-refresh validation.");
  }

  await sqlClient`
    insert into industrial_sites (
      slug,
      facility_name,
      operator_name,
      naics_code,
      status,
      location,
      active_year,
      date_range_label,
      category,
      subcategory,
      layer_group,
      evidence_type,
      confidence_level,
      geographic_level,
      summary,
      notes,
      tags,
      source_ids,
      source_name,
      source_url,
      source_updated_at,
      ingestion_version,
      metadata
    )
    values (
      ${TEMP_INDUSTRIAL_SLUG},
      ${"Cache refresh validation facility"},
      ${"Toxinmap QA"},
      ${"325199"},
      ${"reported"},
      ST_SetSRID(ST_Point(${-78.889}, ${34.991}), 4326),
      ${2024},
      ${"2024"},
      ${"Facility footprint"},
      ${"Cache refresh validation"},
      ${"official"},
      ${"proxy"},
      ${"high"},
      ${"facility"},
      ${"Synthetic row used to verify repository cache invalidation after DB changes."},
      ${"Validation-only row."},
      ${JSON.stringify(["validation", "cache-refresh", "industrial"])}::jsonb,
      ${JSON.stringify(["epa-frs"])}::jsonb,
      ${"Cache refresh validator"},
      ${"https://example.test/cache-refresh"},
      ${"2026-04-16T00:00:00+00:00"},
      ${"cache_refresh_validation_v1"},
      ${JSON.stringify({
        frsId: TEMP_FRS_ID,
        signalFamilies: ["industrial"],
        chemicalMarkers: ["benzene"],
        locationLabel: "Cape Fear test focus",
      })}::jsonb
    )
    on conflict (slug) do update set
      facility_name = excluded.facility_name,
      operator_name = excluded.operator_name,
      naics_code = excluded.naics_code,
      status = excluded.status,
      location = excluded.location,
      active_year = excluded.active_year,
      date_range_label = excluded.date_range_label,
      category = excluded.category,
      subcategory = excluded.subcategory,
      layer_group = excluded.layer_group,
      evidence_type = excluded.evidence_type,
      confidence_level = excluded.confidence_level,
      geographic_level = excluded.geographic_level,
      summary = excluded.summary,
      notes = excluded.notes,
      tags = excluded.tags,
      source_ids = excluded.source_ids,
      source_name = excluded.source_name,
      source_url = excluded.source_url,
      source_updated_at = excluded.source_updated_at,
      ingestion_version = excluded.ingestion_version,
      metadata = excluded.metadata,
      updated_at = now()
  `;
}

async function waitForEntityState(
  baseUrl: string,
  expectTempEntity: boolean,
  label: string,
) {
  const deadline = Date.now() + 120_000;
  let lastPresence = false;

  while (Date.now() < deadline) {
    lastPresence = await fetchTempEntityPresence(baseUrl);
    if (lastPresence === expectTempEntity) {
      return {
        tempEntityPresent: lastPresence,
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }

  throw new Error(
    `${label} did not reach the expected cache state. ` +
      `Expected tempEntityPresent=${expectTempEntity}, ` +
      `last observed tempEntityPresent=${lastPresence}.`,
  );
}

async function main() {
  const baseUrl = getBaseUrl();

  await cleanupTempRow();

  try {
    if (await fetchTempEntityPresence(baseUrl)) {
      throw new Error("Expected cache-refresh temp industrial row to be absent before validation starts.");
    }

    await insertTempRow();
    const afterInsert = await waitForEntityState(
      baseUrl,
      true,
      "Post-insert cache refresh",
    );

    await cleanupTempRow();
    const afterDelete = await waitForEntityState(
      baseUrl,
      false,
      "Post-delete cache refresh",
    );

    console.log("PASS entity cache refresh validation");
    console.log(
      JSON.stringify(
        {
          baseUrl,
          afterInsert,
          afterDelete,
        },
        null,
        2,
      ),
    );
  } finally {
    await cleanupTempRow();
    await closeDbConnection();
  }
}

main().catch((error) => {
  console.error("FAIL entity cache refresh validation");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
