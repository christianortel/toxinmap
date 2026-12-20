import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPinned } from "lucide-react";
import type { CaseStudyRecord } from "@/types/data";
import { EvidenceBadge } from "@/components/evidence-badge";

export function CaseStudyCard({ study }: { study: CaseStudyRecord }) {
  return (
    <Link
      href={`/case-studies/${study.slug}`}
      className="group surface-panel editorial-gradient flex h-full flex-col justify-between overflow-hidden p-0 transition duration-500 hover:-translate-y-1 hover:border-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(7,9,11,0.9)]"
    >
      <div className="relative aspect-[16/8.5] overflow-hidden border-b border-white/8">
        <Image
          src={study.hero.imageUrl}
          alt={study.hero.imageAlt}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover transition duration-700 group-hover:scale-[1.035]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_38%,rgba(5,8,10,0.88))]" />
        <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[9px] uppercase tracking-[0.16em] text-white/75 backdrop-blur-xl">
          Illustrative AI editorial image
        </span>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
          <p className="eyebrow text-white/80">{study.hero.eyebrow}</p>
          <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white/80 backdrop-blur-xl">
            {study.category}
          </span>
        </div>
      </div>

      <div className="flex h-full flex-col justify-between p-6">
      <div>
        <div className="mb-5 flex items-center justify-between gap-4">
          <p className="eyebrow">{study.dateRangeLabel}</p>
          <ArrowUpRight className="h-4 w-4 text-[var(--foreground-soft)] transition group-hover:text-white" />
        </div>
        <h3 className="font-serif text-3xl tracking-[-0.05em] text-white">{study.title}</h3>
        <p className="mt-4 body-sm">{study.subtitle}</p>
      </div>

      <div className="mt-8 space-y-5">
        <div className="flex items-center gap-2 text-sm text-[var(--foreground-soft)]">
          <MapPinned className="h-4 w-4 text-[var(--accent-water)]" />
          {study.location}
        </div>
        <p className="body-sm text-[var(--foreground-soft)]">{study.whyItMatters}</p>
        <div className="flex flex-wrap gap-2">
          {study.evidenceMix.slice(0, 3).map((item) => (
            <EvidenceBadge key={item} evidence={item} />
          ))}
        </div>
      </div>
      </div>
    </Link>
  );
}
