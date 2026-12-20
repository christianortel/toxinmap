export const siteConfig = {
  name: "toxinmap.com",
  tagline: "See what is nearby. Follow the evidence.",
  description:
    "A global-horizon, U.S.-first atlas connecting reproductive-health research with reported industrial releases, PFAS and wastewater pathways, power infrastructure, and legal history across place and time.",
  navigation: [
    { href: "/", label: "Map" },
    { href: "/coverage", label: "Coverage" },
    { href: "/sources", label: "Sources" },
    { href: "/methodology", label: "Methodology" },
    { href: "/case-studies", label: "Case Studies" },
    { href: "/about", label: "About" },
  ],
} as const;

export const layerGroupLabels = {
  official: "Official",
  emerging: "Emerging",
  wildlife: "Wildlife",
  reproductive: "Reproductive",
  legal: "Legal",
} as const;
