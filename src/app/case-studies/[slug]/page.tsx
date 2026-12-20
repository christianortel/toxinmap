import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { fieldStudies } from "@/data/mock/case-studies";
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return fieldStudies.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const study = fieldStudies.find((item) => item.slug === slug);
  if (!study) notFound();
  return {
    title: study.title,
    description: study.subtitle,
    alternates: { canonical: "/case-studies/" + study.slug },
  };
}
export default async function CaseStudy({ params }: Props) {
  const { slug } = await params;
  const index = fieldStudies.findIndex((item) => item.slug === slug);
  if (index < 0) notFound();
  const study = fieldStudies[index];
  const next = fieldStudies[(index + 1) % fieldStudies.length];
  return (
    <article className="page-shell pt-3 pb-12 md:pt-6">
      <Link
        className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm text-slate-300 hover:text-white"
        href="/case-studies"
      >
        <ArrowLeft size={16} />
        All case studies
      </Link>
      <header className="guide-photo surface-panel">
        <Image
          priority
          unoptimized
          src={study.hero.imageUrl}
          alt={study.hero.imageAlt}
          fill
          className="object-cover"
        />
        <span className="guide-label">AI illustration</span>
        <div className="space-y-3">
          <p className="eyebrow">{study.category}</p>
          <h1 className="text-white">{study.title}</h1>
          <p className="text-sm text-slate-200">
            {study.location} · {study.region} · {study.dateRangeLabel}
          </p>
        </div>
      </header>
      <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:gap-12">
        <section className="space-y-4">
          <h2 className="text-3xl text-white">{study.subtitle}</h2>
          {study.narrative.map((text) => (
            <p className="body-md" key={text}>
              {text}
            </p>
          ))}
          <h2 className="pt-3 text-2xl text-white">
            What the evidence tells us
          </h2>
          <p className="body-md">{study.whyItMatters}</p>
        </section>
        <aside className="surface-panel p-6">
          <h2 className="text-xl text-white">Explore the map</h2>
          <p className="body-sm my-4">{study.methodologyNote}</p>
          <Link href={study.href} prefetch={false} className="guide-action">
            {study.action}
            <ArrowRight className="shrink-0" size={17} />
          </Link>
          <h2 className="mt-6 mb-2 border-t border-white/10 pt-6 text-xl text-white">
            Original sources
          </h2>
          {study.references.map(([label, url]) => (
            <a
              key={url}
              className="guide-link flex min-h-11 items-center justify-between gap-2 py-2 text-sm leading-6"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {label}
              <ArrowUpRight size={17} className="shrink-0" />
            </a>
          ))}
        </aside>
      </div>
      <Link
        className="mt-10 flex items-center justify-between gap-4 border-t border-white/15 pt-6 hover:text-orange-200"
        href={"/case-studies/" + next.slug}
      >
        <span>
          <span className="eyebrow mb-2 block">Next study</span>
          <span className="text-2xl">{next.title}</span>
        </span>
        <ArrowRight className="shrink-0" />
      </Link>
    </article>
  );
}
