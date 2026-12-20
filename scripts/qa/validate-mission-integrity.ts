import { readFile } from "node:fs/promises";
import path from "node:path";
import { explorerLayerDefinitions } from "@/content/explorer-data";
import { mockSources } from "@/data/mock/sources";
import { siteConfig } from "@/lib/site";

function requireText(haystack: string, pattern: RegExp, message: string) {
  if (!pattern.test(haystack)) {
    throw new Error(message);
  }
}

async function main() {
  const reproductiveContextLayer = explorerLayerDefinitions.find(
    (layer) => layer.id === "reproductive-regions",
  );
  if (!reproductiveContextLayer) {
    throw new Error("Expected the current endocrine pathway context layer to exist.");
  }

  if (reproductiveContextLayer.label !== "Endocrine pathway context") {
    throw new Error(
      `Expected the current derived layer to be labeled "Endocrine pathway context", received "${reproductiveContextLayer.label}".`,
    );
  }

  requireText(
    reproductiveContextLayer.description,
    /not a sperm, ovarian-reserve, infertility, or other health measurement/i,
    "The current derived layer must explicitly say that it is not reproductive outcome data.",
  );

  const worldBankFertility = mockSources.find((source) => source.id === "world-bank-fertility");
  if (!worldBankFertility || worldBankFertility.lifecycle !== "planned") {
    throw new Error("World Bank total fertility rate must remain planned until ingestion is real.");
  }
  requireText(
    `${worldBankFertility.description} ${worldBankFertility.caveats.join(" ")}`,
    /births per woman/i,
    "World Bank total fertility rate must be defined as births per woman.",
  );
  requireText(
    `${worldBankFertility.description} ${worldBankFertility.caveats.join(" ")}`,
    /not .*biological/i,
    "World Bank total fertility rate must be separated from biological reproductive measures.",
  );

  const whoInfertility = mockSources.find((source) => source.id === "who-infertility");
  if (!whoInfertility || whoInfertility.lifecycle !== "planned") {
    throw new Error("WHO infertility prevalence must remain planned until ingestion is real.");
  }

  requireText(
    siteConfig.description,
    /global-horizon, U\.S\.-first/i,
    "Public metadata must preserve the global-horizon, U.S.-first scope boundary.",
  );

  const root = process.cwd();
  const charter = await readFile(
    path.join(root, "docs", "MISSION_AND_EDITORIAL_CHARTER.md"),
    "utf8",
  );
  // The public repository contains the charter. Also validate the original
  // project brief when it is available in the local workspace.
  const documents = new Map([["mission charter", charter]]);
  try {
    const brief = await readFile(path.join(root, "MASTER_PROMPT_FROM_SCRATCH.md"), "utf8");
    documents.set("master prompt", brief);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const repositorySource = await readFile(
    path.join(root, "src", "lib", "data", "repository.ts"),
    "utf8",
  );

  for (const [name, text] of documents) {
    requireText(
      text,
      /reproductive outcomes? and environmental context/i,
      `The ${name} must preserve the two-lens outcome/context architecture.`,
    );
    requireText(
      text,
      /do not create an "egg production" heatmap|egg production.*not/i,
      `The ${name} must reject a synthetic regional egg-production layer.`,
    );
    requireText(
      text,
      /proximity is not exposure|proximity does not prove exposure|proximity.*not proof/i,
      `The ${name} must preserve the proximity guardrail.`,
    );
  }

  requireText(
    repositorySource,
    /not semen, ovarian-reserve, infertility, cancer, or other human-outcome data/i,
    "Repository health copy must identify derived endocrine context as non-outcome data.",
  );

  console.log("PASS mission integrity validation");
  console.log(
    JSON.stringify(
      {
        scope: "global-horizon, U.S.-first",
        currentDerivedLayer: reproductiveContextLayer.label,
        reproductiveOutcomeSources: {
          worldBankFertility: worldBankFertility.lifecycle,
          whoInfertility: whoInfertility.lifecycle,
        },
        guardrails: [
          "outcomes remain separate from environmental context",
          "no synthetic egg-production map",
          "proximity is not exposure or causation",
        ],
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("FAIL mission integrity validation");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
