import snapshot from "@/data/release-atlas.json" with { type: "json" };

export const releaseMeta = snapshot.meta;

/** Keep EPA's full reporting definition alongside shorter marker labels. */
function chemicalLabel(name: string) {
  return name
    .replace(/ \(acid aerosols including .*\)$/, " aerosols")
    .replace(/ \(water dissociable; .*\)$/, " (aqueous)")
    .replace(/\s*\((except for |only persons who |except when ).*\)$/, "")
    .replace(/\s+/g, " ");
}

/** Ranked by reported on-site mass. Every mass in the snapshot is in pounds. */
export const releaseAreas = snapshot.areas.map((area) => ({
  ...area,
  chemicals: area.chemicals.map(([index, pounds]) => {
    const fullName = snapshot.names[index];
    return { name: chemicalLabel(fullName), fullName, pounds };
  }),
}));

export type ReleaseArea = (typeof releaseAreas)[number];
