"use client";
import { useState } from "react";
import { CaseStudyCard } from "@/components/case-study-card";
import { fieldStudies } from "@/data/mock/case-studies";

export function CaseStudiesGrid() {
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/);
  const studies = fieldStudies.filter((study) => {
    const value = [
      study.title,
      study.location,
      study.region,
      study.category,
      study.summary,
      ...study.tags,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => value.includes(term));
  });
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search case studies"
          className="w-full max-w-md min-w-0 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder:text-slate-400"
          placeholder="Search places, chemicals or species"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span className="body-sm" role="status">
          {studies.length} of {fieldStudies.length} studies
        </span>
        {query && (
          <button
            type="button"
            className="guide-action"
            onClick={() => setQuery("")}
          >
            Show all studies
          </button>
        )}
      </div>
      {studies.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {studies.map((study) => (
            <CaseStudyCard key={study.id} study={study} />
          ))}
        </div>
      ) : (
        <p className="body-md min-h-44">
          No studies match this search. Try PFAS, bass or Pittsburgh.
        </p>
      )}
    </>
  );
}
