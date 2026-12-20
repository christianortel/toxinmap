export {};

import {
  getLocalObjectRadius,
  getLocalObjectRenderStyle,
} from "@/lib/map/globe-rendering";
import {
  buildPublicGlobeTileUrl,
  resolvePublicGlobeTileProvider,
} from "@/lib/map/globe-surface";

async function main() {
  const lowLevelTile = buildPublicGlobeTileUrl(0, 0, 0);
  if (lowLevelTile !== "https://tile.openstreetmap.org/0/0/0.png") {
    throw new Error(`Expected level 0 detail tile to use the Web Mercator tile grid, received ${lowLevelTile}.`);
  }

  const baseLevelTile = buildPublicGlobeTileUrl(7, 3, 2);
  if (baseLevelTile !== "https://tile.openstreetmap.org/2/3/3.png") {
    throw new Error(`Expected level 2 tile coordinates to wrap and clamp correctly, received ${baseLevelTile}.`);
  }

  const detailedTile = buildPublicGlobeTileUrl(10, 5, 5);
  if (detailedTile !== "https://tile.openstreetmap.org/5/10/5.png") {
    throw new Error(`Expected higher-level globe tiles to route to OSM, received ${detailedTile}.`);
  }

  const wrappedTile = buildPublicGlobeTileUrl(-1, 99, 4);
  if (wrappedTile !== "https://tile.openstreetmap.org/4/15/15.png") {
    throw new Error(`Expected higher-level globe tile coordinates to wrap/clamp correctly, received ${wrappedTile}.`);
  }

  const licensedProvider = resolvePublicGlobeTileProvider({
    providerId: "maptiler",
    maptilerKey: "contract-key",
  });
  const licensedTile = licensedProvider.buildUrl(-1, 99, 4);
  if (
    licensedProvider.id !== "maptiler" ||
    !licensedProvider.isProductionConfigured ||
    licensedTile !==
      "https://api.maptiler.com/maps/streets-v2/256/4/15/15.png?key=contract-key"
  ) {
    throw new Error(
      `Expected the licensed provider adapter to normalize and build MapTiler tiles, received ${licensedTile}.`,
    );
  }

  const missingCredentialFallback = resolvePublicGlobeTileProvider({
    providerId: "maptiler",
  });
  if (
    missingCredentialFallback.id !== "openstreetmap" ||
    missingCredentialFallback.isProductionConfigured
  ) {
    throw new Error(
      "Expected a missing licensed-provider credential to fall back explicitly to the public OSM adapter.",
    );
  }

  const closeRadius = getLocalObjectRadius(0.005, 100, 220_000, false);
  const selectedCloseRadius = getLocalObjectRadius(0.005, 100, 220_000, true);
  const farRadius = getLocalObjectRadius(0.005, 100, 1_100_000, false);

  if (!(closeRadius < 0.02)) {
    throw new Error(`Expected close local marker radius to stay below blob size, received ${closeRadius.toFixed(4)}.`);
  }

  if (!(selectedCloseRadius > closeRadius && selectedCloseRadius < 0.025)) {
    throw new Error(
      `Expected selected close local marker radius to remain emphasized but bounded, received ${selectedCloseRadius.toFixed(4)}.`,
    );
  }

  if (!(farRadius > closeRadius && farRadius < 0.03)) {
    throw new Error(`Expected far local marker radius to grow slightly but remain bounded, received ${farRadius.toFixed(4)}.`);
  }

  const unselectedStyle = getLocalObjectRenderStyle(
    { layerId: "pfas-sites", pointRadius: 0.005 },
    100,
    220_000,
    false,
  );
  const selectedStyle = getLocalObjectRenderStyle(
    { layerId: "pfas-sites", pointRadius: 0.005 },
    100,
    220_000,
    true,
  );

  if (!(selectedStyle.selectionBeaconRadius && selectedStyle.selectionBeaconRadius > selectedStyle.haloRadius)) {
    throw new Error("Expected selected close local marker beacon to remain visible outside the halo.");
  }

  if (!(unselectedStyle.hitRadius > unselectedStyle.haloRadius && unselectedStyle.haloRadius > unselectedStyle.coreRadius)) {
    throw new Error("Expected local close marker hit shell and halo hierarchy to remain intact.");
  }

  console.log("PASS globe surface contract");
  console.log(
    JSON.stringify(
      {
        tiles: {
          lowLevelTile,
          baseLevelTile,
          detailedTile,
          wrappedTile,
          licensedTile,
          missingCredentialFallback: missingCredentialFallback.id,
        },
        radii: {
          closeRadius: Number(closeRadius.toFixed(4)),
          selectedCloseRadius: Number(selectedCloseRadius.toFixed(4)),
          farRadius: Number(farRadius.toFixed(4)),
        },
        shells: {
          coreRadius: Number(unselectedStyle.coreRadius.toFixed(4)),
          haloRadius: Number(unselectedStyle.haloRadius.toFixed(4)),
          hitRadius: Number(unselectedStyle.hitRadius.toFixed(4)),
          selectedBeaconRadius: Number(selectedStyle.selectionBeaconRadius!.toFixed(4)),
        },
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("FAIL globe surface contract");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
