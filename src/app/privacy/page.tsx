import { SectionIntro } from "@/components/section-intro";

export default function PrivacyPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Privacy"
        title="The atlas can work without an account or personal profile."
        body="Effective July 17, 2026. toxinmap is designed for public exploration. Location is requested only when you choose Locate me, and the browser controls whether that coordinate is shared."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">Location and searches</h2>
          <p className="mt-3 body-md">
            Search terms and optional browser location are used to prepare the requested map view.
            Browser coordinates are not attached to an account or public profile. Do not enter
            private medical, legal, or identifying information into search.
          </p>
        </section>
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">Hosting and operational logs</h2>
          <p className="mt-3 body-md">
            The site host may process ordinary request metadata such as IP address, user agent,
            requested URL, timing, and security events to deliver and protect the service.
            toxinmap does not use that information to build advertising profiles.
          </p>
        </section>
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">External processors</h2>
          <p className="mt-3 body-md">
            The globe requests detailed map tiles from USGS, which can reveal the area in view.
            Choosing an hourly forecast sends coordinates rounded in the browser to 0.1° through
            ToxinMap to the National Weather Service. The manual wind and river views do not
            require a weather request. The advanced explorer requests map imagery from OpenStreetMap. Address
            searches are proxied through toxinmap to the U.S. Census Geocoder. Those providers may
            receive the technical request information required to answer a request, subject to
            their own terms.
          </p>
        </section>
        <section className="surface-panel p-6">
          <h2 className="font-serif text-2xl text-white">Retention and choices</h2>
          <p className="mt-3 body-md">
            toxinmap does not provide accounts, saved personal profiles, or a location-history
            feature. You can deny or revoke browser location permission at any time and use place
            search instead. Operational logs should be retained only as long as needed for
            security, reliability, and legal obligations.
          </p>
        </section>
      </div>
    </div>
  );
}
