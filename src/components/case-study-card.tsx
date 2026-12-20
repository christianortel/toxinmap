import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CaseStudyRecord } from "@/types/data";
export function CaseStudyCard({ study }: { study: CaseStudyRecord }) {
  return (
    <Link
      href={"/case-studies/" + study.slug}
      className="group surface-panel flex min-w-0 flex-col overflow-hidden transition-colors hover:border-orange-300/70"
    >
      <div className="relative aspect-[16/9]">
        <Image
          unoptimized
          src={study.hero.imageUrl}
          alt={study.hero.imageAlt}
          fill
          className="object-cover"
        />
        <span className="guide-label absolute right-3 bottom-3">
          AI illustration
        </span>
      </div>
      <div className="flex grow flex-col p-6">
        <p className="eyebrow">{study.location}</p>
        <h2 className="mt-3 text-2xl leading-tight text-white">
          {study.title}
        </h2>
        <p className="body-md mt-3 mb-6">{study.subtitle}</p>
        <span className="mt-auto flex items-center justify-between gap-3 text-sm text-slate-300">
          {study.dateRangeLabel}
          <ArrowRight
            size={21}
            className="text-orange-300 transition-transform motion-safe:group-hover:translate-x-1"
          />
        </span>
      </div>
    </Link>
  );
}
