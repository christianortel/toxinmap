import { Atlas } from "@/components/atlas/atlas";
import { redirect } from "next/navigation";

export const metadata = {
  description:
    "Find nearby facilities, see chemicals reported to EPA, compare outdoor air measurements and trace possible wind and river paths across the United States.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Preserve shared investigations from the original record explorer.
  const query = await searchParams;
  if (
    [
      "entity",
      "layers",
      "groups",
      "chips",
      "cameraLng",
      "q",
      "place",
      "year",
      "e2e",
    ].some((key) => key in query)
  ) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === "string") params.set(key, value);
      else value?.forEach((item) => params.append(key, item));
    }
    redirect("/explore?" + params);
  }
  return (
    <Atlas
      initialEvidence={
        query.evidence === "cancer" ||
        query.evidence === "research" ||
        query.evidence === "cases"
          ? query.evidence
          : undefined
      }
      initialEntry={typeof query.entry === "string" ? query.entry : undefined}
      initialCancer={
        typeof query.cancer === "string" ? query.cancer : undefined
      }
      initialDiagnosis={Number(query.diagnosis)}
      initialLive={
        query.live === "air" || query.live === "water" ? query.live : undefined
      }
      liveExample={
        query.example === "desmoines" ||
        query.example === "detroit" ||
        query.example === "philadelphia"
          ? query.example
          : undefined
      }
      initialAir={query.air === "1"}
      initialPollutant={
        typeof query.pollutant === "string" ? query.pollutant : undefined
      }
      initialExample={
        query.example === "pittsburgh"
          ? query.flow === "water"
            ? "water"
            : "air"
          : undefined
      }
      initialFinder={query.nearby === "1"}
      initialFacility={
        typeof query.facility === "string" ? query.facility : undefined
      }
      initialSubstance={
        typeof query.substance === "string" ? query.substance : undefined
      }
      initialMedium={
        typeof query.medium === "string" ? query.medium : undefined
      }
      initialYear={Number(query.period)}
      initialChemical={
        typeof query.compound === "string" ? query.compound : undefined
      }
      initialRecord={
        typeof query.record === "string" ? query.record : undefined
      }
    />
  );
}
