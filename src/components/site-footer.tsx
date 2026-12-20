import Link from "next/link";
import { siteConfig } from "@/lib/site";
export function SiteFooter() {
  return (
    <footer className="guide-footer">
      <div className="page-shell">
        <strong>ToxinMap</strong>
        <nav aria-label="Footer">
          {[
            ...siteConfig.navigation,
            { label: "Advanced explorer", href: "/explore" },
            { label: "Privacy", href: "/privacy" },
            { label: "Terms", href: "/terms" },
          ].map(({ href, label }) => (
            <Link key={href} href={href} prefetch={false}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
