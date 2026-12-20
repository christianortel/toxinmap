"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  const path = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);
  const links = siteConfig.navigation.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      prefetch={false}
      aria-current={
        path === href || path.startsWith(href + "/") ? "page" : undefined
      }
      onClick={() => setOpen(false)}
    >
      {label}
    </Link>
  ));
  return (
    <header className="guide-header">
      <div className="page-shell">
        <Link className="guide-brand" href="/" prefetch={false}>
          <svg
            width="34"
            height="34"
            viewBox="0 0 40 40"
            fill="none"
            stroke="#ff7547"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <circle cx="20" cy="20" r="17" />
            <g transform="rotate(-36 20 20)" strokeLinecap="round">
              <path d="M4 14 Q11 10 20 14 T36 14 M3 20 Q11 16 20 20 T37 20 M4 26 Q11 22 20 26 T36 26 M8 32 Q13 29 20 32 T32 32 M8 8 Q13 5 20 8 T32 8" />
            </g>
          </svg>
          ToxinMap
        </Link>
        <nav aria-label="Main" className="guide-wide">
          {links}
        </nav>
        <Link className="guide-near" href="/?nearby=1" prefetch={false}>
          <LocateFixed size={16} />
          Near me
        </Link>
        <button
          ref={toggle}
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-site-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <nav aria-label="Mobile" id="mobile-site-nav" hidden={!open}>
        {links}
      </nav>
    </header>
  );
}
