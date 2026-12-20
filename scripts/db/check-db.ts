import { count, sql } from "drizzle-orm";
import { closeDbConnection, getDb } from "@/db/client";
import {
  hazardousSites,
  healthConcernContext,
  industrialSites,
  pfasSites,
  powerPlants,
  reproductiveIndicators,
  sentinelSpeciesRecords,
  spermStudies,
  sourceRegistry,
  toxicReleaseRecords,
  wastewaterSites,
  fertilityTrends,
} from "@/db/schema";

function validPointPredicate(pointSql: ReturnType<typeof sql>) {
  return sql`${pointSql} IS NOT NULL
    AND ST_X(${pointSql}) BETWEEN -180 AND 180
    AND ST_Y(${pointSql}) BETWEEN -90 AND 90`;
}

async function main() {
  const db = getDb();
  if (!db) {
    console.error("DATABASE_URL is not configured.");
    process.exitCode = 1;
    return;
  }

  const [
    [{ industrialCount }],
    [{ toxicReleaseCount }],
    [{ pfasCount }],
    [{ wastewaterCount }],
    [{ powerPlantCount }],
    [{ hazardousSiteCount }],
    [{ legalMarkerCount }],
    [{ legalContextRecordCount }],
    [{ sentinelSpeciesCount }],
    [{ reproductiveIndicatorCount }],
    [{ spermStudyCount }],
    [{ fertilityTrendCount }],
    [{ sourceCount }],
  ] = await Promise.all([
    db
      .select({ industrialCount: count() })
      .from(industrialSites)
      .where(validPointPredicate(sql`${industrialSites.location}`)),
    db.select({ toxicReleaseCount: count() }).from(toxicReleaseRecords),
    db
      .select({ pfasCount: count() })
      .from(pfasSites)
      .where(validPointPredicate(sql`${pfasSites.location}`)),
    db
      .select({ wastewaterCount: count() })
      .from(wastewaterSites)
      .where(validPointPredicate(sql`${wastewaterSites.outfallLocation}`)),
    db
      .select({ powerPlantCount: count() })
      .from(powerPlants)
      .where(validPointPredicate(sql`${powerPlants.location}`)),
    db
      .select({ hazardousSiteCount: count() })
      .from(hazardousSites)
      .where(validPointPredicate(sql`ST_Centroid(${hazardousSites.boundary})`)),
    db
      .select({
        legalMarkerCount: sql<number>`count(distinct ${healthConcernContext.id})`,
      })
      .from(healthConcernContext)
      .innerJoin(
        industrialSites,
        sql`${industrialSites.slug} = concat('frs-', ${healthConcernContext.metadata}->>'frsId')`,
      )
      .where(
        sql`${validPointPredicate(sql`${industrialSites.location}`)}
          AND ${healthConcernContext.layerGroup} = ${"legal"}`,
      ),
    db.select({ legalContextRecordCount: count() }).from(healthConcernContext),
    db
      .select({ sentinelSpeciesCount: count() })
      .from(sentinelSpeciesRecords)
      .where(validPointPredicate(sql`${sentinelSpeciesRecords.location}`)),
    db.select({ reproductiveIndicatorCount: count() }).from(reproductiveIndicators),
    db
      .select({ spermStudyCount: count() })
      .from(spermStudies)
      .where(validPointPredicate(sql`${spermStudies.location}`)),
    db.select({ fertilityTrendCount: count() }).from(fertilityTrends),
    db.select({ sourceCount: count() }).from(sourceRegistry),
  ]);

  console.log(
    JSON.stringify(
      {
        databaseUrlConfigured: true,
        industrialSites: industrialCount,
        toxicReleaseRecords: toxicReleaseCount,
        pfasSites: pfasCount,
        wastewaterSites: wastewaterCount,
        powerPlants: powerPlantCount,
        hazardousSites: hazardousSiteCount,
        legalMapMarkers: legalMarkerCount,
        legalContextRecords: legalContextRecordCount,
        sentinelSpeciesRecords: sentinelSpeciesCount,
        reproductiveIndicators: reproductiveIndicatorCount,
        spermStudies: spermStudyCount,
        fertilityTrends: fertilityTrendCount,
        sourceRegistry: sourceCount,
      },
      null,
      2,
    ),
  );

  await closeDbConnection();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
