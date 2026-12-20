import Image from "next/image";
import { wildlifePhotos } from "@/data/wildlife-photos";
export function WildlifePhoto({
  id,
  select,
}: {
  id: string;
  select?: () => void;
}) {
  const p = wildlifePhotos[id];
  if (!p) return null;
  const photo = (
    <Image src={p.src} alt={p.alt} unoptimized width={640} height={400} />
  );
  return (
    <figure className="species-photo">
      {select ? <button onClick={select}>{photo}</button> : photo}
      <figcaption>
        {!select && "Reference photo · resized for display · "}
        <a href={p.url} target="_blank" rel="noreferrer">
          {p.credit}
        </a>{" "}
        ·{" "}
        <a target="_blank" href={p.licenseUrl} rel="noreferrer">
          {p.license}
        </a>
      </figcaption>
    </figure>
  );
}
