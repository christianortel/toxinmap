"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./secondary.css";

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const immersive = pathname === "/" || pathname === "/explore";

  if (immersive) {
    return (
      <main id="main-content" className="relative z-10">
        {children}
      </main>
    );
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="relative z-10 guide-content">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
