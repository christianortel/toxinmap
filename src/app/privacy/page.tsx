import { SectionIntro } from "@/components/section-intro";

export const metadata = {
  title: "Privacy",
  description:
    "How ToxinMap handles location, searches, forecasts, map imagery and hosting logs.",
  alternates: { canonical: "/privacy" },
};
export default function PrivacyPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Privacy"
        title="Your location and privacy"
        body="Effective July 17, 2026. You can explore without an account. ToxinMap requests your location only when you choose a location control. Your browser manages permission."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">
            Location and searches
          </h2>
          <p className="mt-3 body-md">
            Search terms and optional browser location are used to prepare the
            requested map view. Browser coordinates are not attached to an
            account or public profile. Do not enter private medical, legal, or
            identifying information into search.
          </p>
        </section>
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">
            Hosting and operational logs
          </h2>
          <p className="mt-3 body-md">
            The site host may process ordinary request metadata such as IP
            address, user agent, requested URL, timing, and security events to
            deliver and protect the service. ToxinMap does not use that
            information to build advertising profiles.
          </p>
        </section>
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">
            External processors
          </h2>
          <p className="mt-3 body-md">
            Both maps can request imagery from the U.S. Geological Survey, which
            can reveal the area in view. Local development versions of the
            advanced explorer may also use OpenStreetMap. The advanced explorer
            can send address searches through ToxinMap to the U.S. Census
            Geocoder.
          </p>
          <p className="mt-3 body-md">
            Choosing a forecast sends coordinates rounded to 0.1° through
            ToxinMap to the National Weather Service. If your browser retries
            directly, the weather service can also receive network details such
            as your IP address. Manual wind and river views work without weather
            requests. Each provider handles requests under its own terms.
          </p>
        </section>
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">
            Retention and choices
          </h2>
          <p className="mt-3 body-md">
            ToxinMap does not provide accounts, saved personal profiles, or a
            location-history feature. You can deny or revoke browser location
            permission at any time and use place search instead. Operational
            logs should be retained only as long as needed for security,
            reliability, and legal obligations.
          </p>
        </section>
      </div>
    </div>
  );
}
