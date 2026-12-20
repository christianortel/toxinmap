"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[toxinmap] route error", error);
  }, [error]);

  return (
    <div className="page-shell flex min-h-[70vh] items-center justify-center py-20">
      <div className="surface-panel max-w-xl p-8 text-center">
        <p className="eyebrow">ToxinMap</p>
        <h1 className="mt-4 font-serif text-4xl tracking-[-0.05em] text-white">
          We couldn’t load this view.
        </h1>
        <p className="mt-4 body-md">
          Try again or open the map to start a new search.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-7 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black"
        >
          Retry view
        </button>
        <Link
          href="/"
          className="ml-4 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Open map
        </Link>
      </div>
    </div>
  );
}
