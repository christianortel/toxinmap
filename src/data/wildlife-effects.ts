import tests from "./wildlife-tests.json" with { type: "json" };

type Effect = { text: string; source: string; url: string };

// Lab estimates use water concentrations, never the reported annual mass.
export const wildlifeEffects: Record<string, Effect> = {};
for (const row of tests) {
  if (row.mean !== undefined) {
    wildlifeEffects[row.id] = {
      text: `In EPA’s 96-hour lab tests with fathead minnows, the estimated concentration for 50% mortality was ${row.mean.toLocaleString("en-US", { maximumSignificantDigits: 6 })} mg/L in water.`,
      source: "U.S. EPA · Duluth fathead minnow database",
      url: "https://archive.epa.gov/med/med_archive_03/web/html/fathead_minnow.html",
    };
    continue;
  }
  const medium = row.medium === "SW" ? "saltwater" : "freshwater";
  const units = row.unit.replace("AI ", "");
  const scale = units === "ug/L" && row.value >= 1000 ? 1000 : 1;
  const unit = scale === 1000 ? "mg/L" : units.replace("ug/", "µg/");
  const basis = row.unit.startsWith("AI ")
    ? " of active ingredient"
    : row.matrix === "D"
      ? " dissolved"
      : "";
  const value = (row.value / scale).toLocaleString("en-US", {
    maximumSignificantDigits: 6,
  });
  const effect = row.endpoint === "mortality" ? "mortality" : "immobility";
  const qualifier =
    row.measure === "U"
      ? " The study used nominal concentrations."
      : row.measure === "NR"
        ? " Measurement details were unreported."
        : "";
  wildlifeEffects[row.id] = {
    text: `In a ${row.hour}-hour ${medium} lab test with ${row.common.toLowerCase()} (${row.latin}), the estimated concentration for 50% ${effect} was ${value} ${unit}${basis}.${qualifier}`,
    source: `EPA ECOTOX · ${row.year} · ref ${row.ref} · result ${row.result}`,
    url: row.doi
      ? `https://doi.org/${row.doi}`
      : "https://cfpub.epa.gov/ecotox/",
  };
}

// Specific mechanisms, grouped releases and individual species studies take precedence.
function describe(ids: string[], text: string, source: string, url: string) {
  for (const id of ids) wildlifeEffects[id] = { text, source, url };
}
describe(
  ["lead"],
  "Loons can die within weeks after swallowing a single small lead fishing weight. Grinding in the bird’s gizzard releases the lead.",
  "U.S. Fish and Wildlife Service",
  "https://www.fws.gov/lead-poisoning-in-loons",
);
describe(
  ["lead-compounds", "lead-and-lead-compounds"],
  "Dissolved lead at 1.4–2.3 µmol/L reduced calcium uptake through rainbow trout gills by about 30–40% in a lab test.",
  "Rainbow trout study",
  "https://pubmed.ncbi.nlm.nih.gov/14747413/",
);
describe(
  ["zinc-compounds", "zinc-fume-or-dust"],
  "If zinc dissolves in water, high levels can disrupt salt balance and damage fish gills. Toxicity varies with water chemistry.",
  "Environment and Climate Change Canada · draft assessment",
  "https://www.canada.ca/en/environment-climate-change/services/evaluating-existing-substances/draft-screening-assessment-zinc-compounds.html",
);
describe(
  ["copper", "copper-compounds", "copper-and-copper-compounds"],
  "Dissolved copper can dull a salmon’s sense of smell, making it harder to detect predators or find its way home.",
  "NOAA Fisheries",
  "https://media.fisheries.noaa.gov/dam-migration/stormwater_fact_sheet_3222016.pdf#page=1",
);
describe(
  ["arsenic", "arsenic-compounds", "arsenic-and-arsenic-compounds"],
  "Zebrafish embryos exposed to 2 mmol/L sodium arsenite developed spinal cord abnormalities. This was a high-dose test of one arsenic compound.",
  "Zebrafish embryo study",
  "https://pubmed.ncbi.nlm.nih.gov/19110324/",
);
describe(
  ["manganese", "manganese-compounds", "manganese-and-manganese-compounds"],
  "Elevated manganese in freshwater can disrupt growth and reproduction in aquatic animals. Dissolved concentrations and water chemistry matter.",
  "Environment and Climate Change Canada · draft assessment",
  "https://www.canada.ca/en/environment-climate-change/services/evaluating-existing-substances/draft-assessment-manganese-and-its-compounds.html",
);
describe(
  ["barium", "barium-compounds", "barium-and-barium-compounds"],
  "In a 48-hour test, 17 mg/L of dissolved barium was estimated to immobilize half the water fleas (Ceriodaphnia dubia).",
  "Golding et al. · 2018",
  "https://pubmed.ncbi.nlm.nih.gov/29480964/",
);
describe(
  ["nickel", "nickel-compounds", "nickel-and-nickel-compounds"],
  "A freshwater lab study estimated 50% mortality in rainbow trout at 20.8 mg/L nickel over 96 hours. The result applies to nickel in water.",
  "Rainbow trout study",
  "https://pubmed.ncbi.nlm.nih.gov/15379000/",
);
describe(
  ["mercury", "mercury-compounds", "mercury-and-mercury-compounds"],
  "Fish can accumulate methylmercury. Birds and mammals eating heavily contaminated fish may grow more slowly and produce fewer young.",
  "U.S. EPA · mercury",
  "https://www.epa.gov/mercury/basic-information-about-mercury",
);
describe(
  ["chromium-compounds", "chromium-and-chromium-compounds"],
  "Rainbow trout exposed to 10 mg/L hexavalent chromium for 28 days showed changes in gill tissue and growth. Other chromium forms differ.",
  "Rainbow trout study",
  "https://pubmed.ncbi.nlm.nih.gov/15450870/",
);
describe(
  ["cadmium", "cadmium-compounds", "cadmium-and-cadmium-compounds"],
  "In juvenile rainbow trout, 2.56 µg/L cadmium from cadmium nitrate in water inhibited calcium uptake through the gills.",
  "Rainbow trout study",
  "https://pubmed.ncbi.nlm.nih.gov/11701391/",
);
describe(
  ["selenium", "selenium-compounds", "selenium-and-selenium-compounds"],
  "Selenium can build up in aquatic food chains. Prolonged excess exposure can cause deformities or death in fish larvae.",
  "U.S. EPA · selenium",
  "https://www.epa.gov/wqc/aquatic-life-criterion-selenium",
);
describe(
  ["silver", "silver-compounds", "silver-and-silver-compounds"],
  "In soft water dosed with silver nitrate, researchers estimated 50% mortality in rainbow trout at 3.3 µg/L dissolved silver over 96 hours.",
  "Rainbow trout study",
  "https://pubmed.ncbi.nlm.nih.gov/15180378/",
);
describe(
  ["thallium", "thallium-compounds", "thallium-and-thallium-compounds"],
  "Zebrafish exposed to thallium in water over a long period showed damage to the gills, liver and reproductive tissues.",
  "Zebrafish study",
  "https://pubmed.ncbi.nlm.nih.gov/28913548/",
);
describe(
  ["antimony", "antimony-compounds", "antimony-and-antimony-compounds"],
  "In high-dose water tests spanning 200–800 mg/L antimony, researchers observed weaker heart function and developmental abnormalities in zebrafish embryos.",
  "Zebrafish embryo study",
  "https://pubmed.ncbi.nlm.nih.gov/33975224/",
);
describe(
  ["cobalt", "cobalt-compounds", "cobalt-and-cobalt-compounds"],
  "Long-term cobalt exposure in water slowed growth in pond snails (Lymnaea stagnalis) and lowered calcium levels in their circulating fluid.",
  "Freshwater snail study",
  "https://pubmed.ncbi.nlm.nih.gov/17727948/",
);
describe(
  ["vanadium", "vanadium-compounds"],
  "Long-term vanadium exposure in water reduced survival and reproduction in water fleas. Sensitivity differed among species.",
  "Freshwater zooplankton study",
  "https://pubmed.ncbi.nlm.nih.gov/27871041/",
);
describe(
  ["aluminum-fume-or-dust"],
  "If aluminum enters freshwater, high levels can accumulate on fish gills and interfere with breathing. This effect depends on water chemistry.",
  "U.S. EPA · aluminum",
  "https://www.epa.gov/wqc/aquatic-life-criteria-aluminum",
);
describe(
  ["ammonia"],
  "At high ammonia levels, aquatic animals struggle to clear ammonia from their blood and tissues. The buildup can be fatal. Water pH and temperature affect toxicity.",
  "U.S. EPA · ammonia",
  "https://www.epa.gov/wqc/aquatic-life-criteria-ammonia",
);
describe(
  ["nitrate-compounds-aqueous"],
  "Excess nitrogen can fuel algal blooms. As the algae decay, oxygen can fall so low that fish and shellfish die or leave the area.",
  "U.S. EPA · nutrient pollution",
  "https://www.epa.gov/nutrientpollution/effects-environment",
);
describe(
  ["hydrochloric-acid-aerosols", "sulfuric-acid-aerosols"],
  "If acid deposition lowers water pH to 5, most fish eggs cannot hatch. A reported airborne release alone cannot establish a change in water pH.",
  "U.S. EPA · acidification",
  "https://www.epa.gov/acidrain/effects-acid-rain",
);
describe(
  ["hydrogen-cyanide", "cyanide-compounds"],
  "Long-term exposure to free cyanide in water reduced reproduction in fathead minnows and brook trout. Different compounds release different amounts of free cyanide.",
  "U.S. EPA · cyanides",
  "https://www.epa.gov/sites/default/files/2019-03/documents/ambient-wqc-cyanides-1980.pdf#page=15",
);
describe(
  ["dioxin-and-dioxin-like-compounds"],
  "In trout egg experiments, the dioxin TCDD caused bleeding, swelling around the yolk sac and deaths in newly hatched fish. Potency varies across this group.",
  "U.S. Geological Survey",
  "https://www.usgs.gov/publications/egg-injection-method-assessing-early-life-stage-mortality-polychlorinated-dibenzo-p",
);
describe(
  ["polychlorinated-biphenyls"],
  "Mink fed contaminated fish at 3.7 µg total PCBs per gram of feed had pups with lower survival at 3–6 weeks of age.",
  "Housatonic River mink study",
  "https://pubmed.ncbi.nlm.nih.gov/16764471/",
);
describe(
  ["polycyclic-aromatic-compounds"],
  "Some polycyclic aromatic hydrocarbons in crude oil disrupt heart development in fish embryos. The mixture and exposure level matter.",
  "NOAA Fisheries",
  "https://www.fisheries.noaa.gov/feature-story/crude-oil-causes-heart-and-skull-deformities-haddock",
);
describe(
  ["nonylphenol"],
  "Nonylphenol can mimic estrogen in fish. In male rainbow trout it can stimulate production of a protein normally used to make egg yolk.",
  "U.S. EPA · nonylphenol",
  "https://www.epa.gov/sites/default/files/2019-03/documents/ambient-wqc-nonylphenol-final.pdf#page=34",
);
describe(
  ["nonylphenol-ethoxylates"],
  "These surfactants can harm aquatic organisms. They can break down into nonylphenol, which persists in water and can mimic estrogen.",
  "U.S. EPA · nonylphenol ethoxylates",
  "https://www.epa.gov/assessing-and-managing-chemicals-under-tsca/risk-management-nonylphenol-and-nonylphenol-ethoxylates",
);
describe(
  ["bisphenol-a-bpa"],
  "In a 164-day lab test, BPA at nominal concentrations of 64 µg/L and above raised an egg-yolk protein in both sexes. Researchers found no significant change in egg production.",
  "Fathead minnow study",
  "https://pubmed.ncbi.nlm.nih.gov/22865792/",
);
describe(
  ["pfos"],
  "EPA based its freshwater guidance on studies of how PFOS exposure affects survival, growth and reproduction in aquatic organisms. Effects depend on dose and duration.",
  "U.S. EPA · PFOS",
  "https://www.epa.gov/wqc/aquatic-life-criteria-perfluorooctane-sulfonate-pfos",
);
describe(
  ["pfoa"],
  "Freshwater studies document effects of PFOA on aquatic organisms’ survival, growth and reproduction. EPA considered both short and prolonged exposure.",
  "U.S. EPA · PFOA",
  "https://www.epa.gov/wqc/aquatic-life-criteria-perfluorooctanoic-acid-pfoa",
);
describe(
  ["ozone"],
  "Sensitive plants take in ozone through their leaves. It can reduce photosynthesis and slow growth, changing wildlife habitat.",
  "U.S. EPA · ground-level ozone",
  "https://www.epa.gov/ground-level-ozone-pollution/ecosystem-effects-ozone-pollution",
);
describe(
  ["hydrogen-fluoride"],
  "A concentrated hydrogen fluoride vapor cloud can burn plant and animal tissue. Fluoride exposure can kill tissue at leaf tips.",
  "U.S. EPA · hydrogen fluoride",
  "https://archive.epa.gov/emergencies/docs/chem/web/pdf/hydro.pdf#page=30",
);
describe(
  ["ethylene"],
  "Airborne ethylene can inhibit growth and injure flowers in sensitive plants such as carnations. Effects depend on concentration and exposure time.",
  "U.S. EPA · hydrocarbons",
  "https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=9100E34S.TXT",
);
describe(
  ["peracetic-acid"],
  "Atlantic salmon exposed to peracetic acid in water mounted a stress response. Blood antioxidant capacity rose especially at 2.4 parts per million and above.",
  "Atlantic salmon study",
  "https://pubmed.ncbi.nlm.nih.gov/31425829/",
);
describe(
  ["acrylonitrile"],
  "At 0.4 mg/L acrylonitrile in seawater, juvenile flounder developed tail deformities. The study reported a 38% malformation rate after 28 days.",
  "Juvenile marine flounder study",
  "https://pubmed.ncbi.nlm.nih.gov/30341758/",
);
describe(
  ["benzo-g-h-i-perylene"],
  "In a 96-hour zebrafish embryo test, the reported concentration range for 50% mortality from benzo[ghi]perylene was 0.1–1 mg/L.",
  "Zebrafish embryo study",
  "https://pubmed.ncbi.nlm.nih.gov/43143264/",
);
describe(
  [
    "diisocyanates",
    "toluene-2-4-diisocyanate",
    "toluene-diisocyanate-mixed-isomers",
  ],
  "EPA describes 2,4-toluene diisocyanate as slightly toxic to aquatic life in short exposures. This particular isomer reacts rapidly with water.",
  "U.S. EPA · ecological fact sheets",
  "https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=9100CFCS.TXT",
);
describe(
  ["certain-glycol-ethers"],
  "EPA found low acute toxicity to fish for several glycol ethers, including diethylene glycol monobutyl ether. Other compounds and longer exposures may differ.",
  "U.S. EPA · glycol ether reassessment",
  "https://19january2021snapshot.epa.gov/sites/static/files/2015-04/documents/glycolethers.pdf#page=16",
);
describe(
  ["asbestos-friable"],
  "Researchers detected asbestos fibers in grass carp and rainbow trout in a pond with contaminated sediment. The study documented exposure without establishing harm to the fish.",
  "Milan pond study",
  "https://pubmed.ncbi.nlm.nih.gov/31268427/",
);
describe(
  ["n-methyl-2-pyrrolidone"],
  "EPA expects little buildup of this solvent in fish tissue based on how it partitions between water and fat. This assessment addresses accumulation only.",
  "U.S. EPA · NMP reassessment",
  "https://www.epa.gov/sites/default/files/2015-04/documents/methyl.pdf#page=26",
);
describe(
  ["beryllium", "beryllium-compounds", "beryllium-and-beryllium-compounds"],
  "A review of aquatic studies found large differences between beryllium forms. Soluble beryllium sulfate posed a greater long-term hazard than insoluble beryllium metal.",
  "Beryllium aquatic risk review",
  "https://pubmed.ncbi.nlm.nih.gov/42640559/",
);
describe(
  ["1-3-4-6-7-8-hexahydro-4-6-6-7-8-8-hexamethylcyclopenta-g-2-benzopyran"],
  "As Galaxolide (HHCB) increased in test sediment, young freshwater snails grew more slowly and fewer survived. Adult growth and survival were unchanged.",
  "Freshwater snail study",
  "https://pubmed.ncbi.nlm.nih.gov/19108894/",
);
describe(
  ["triglycidyl-isocyanurate"],
  "In a 24-hour lab test, 20% of water fleas became immobile at the highest tested dose of TGIC, measured at 90.6 mg/L in water.",
  "U.S. EPA · TGIC assessment",
  "https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P1013QC7.TXT",
);
describe(
  ["n-hydroxyethylethylenediamine"],
  "In a 48-hour test with water fleas (Daphnia magna), the estimated concentration for 50% immobility was 22 mg/L. The study used nominal concentrations.",
  "Environment and Climate Change Canada · AEEA",
  "https://www.canada.ca/en/environment-climate-change/services/evaluating-existing-substances/screening-assessment21.html",
);
describe(
  ["dichlorobenzene-mixed-isomers"],
  "In separate tests of three dichlorobenzene isomers, concentrations affecting half the water fleas over 48 hours ranged from 2.44 to 28.1 mg/L. A mixture can differ.",
  "U.S. EPA · chlorinated benzenes",
  "https://www.epa.gov/sites/default/files/2019-03/documents/ambient-wqc-chlorinatedbenzenes-1980.pdf#page=22",
);
describe(
  ["polychlorinated-alkanes-c10-c13"],
  "Short-chain chlorinated paraffins can harm aquatic invertebrates within 48 hours. EPA found fish were more sensitive during prolonged exposure. Toxicity varies across this group.",
  "U.S. EPA · short-chain chlorinated paraffins",
  "https://www.epa.gov/sites/production/files/2015-09/documents/sccps_ap_2009_1230_final.pdf#page=4",
);
describe(
  ["isodrin"],
  "EPA lists a 24-hour minnow test in which the estimated isodrin concentration for 50% mortality was 6 parts per billion in water.",
  "U.S. EPA · TRI aquatic toxicity data",
  "https://19january2021snapshot.epa.gov/sites/static/files/documents/hazard_enviro95.pdf#page=2",
);
describe(
  ["pfdoa"],
  "In a five-day test of PFDoA at 0.24–6 mg/L in water, researchers observed shorter bodies and slower swimming in developing zebrafish.",
  "Zebrafish embryo study",
  "https://pubmed.ncbi.nlm.nih.gov/30029309/",
);
describe(
  ["pfteda"],
  "At 10 µmol/L PFTeDA, zebrafish larvae showed increased activity of genes linked to oxidative stress. Researchers observed no change in embryo respiration.",
  "Zebrafish development study",
  "https://pubmed.ncbi.nlm.nih.gov/36548609/",
);
describe(
  ["isosafrole"],
  "In a lab experiment, injecting isosafrole into rainbow trout and eelpout increased a liver enzyme involved in processing chemicals.",
  "Trout and eelpout study",
  "https://pubmed.ncbi.nlm.nih.gov/9972470/",
);
describe(
  ["perfluoropropanoic-acid-pfpra"],
  "A manufacturer’s study of eight short-chain acids including PFPrA reported low toxicity across the aquatic tests conducted. The results describe that group and the species tested.",
  "Industry study · short-chain PFAS",
  "https://pubmed.ncbi.nlm.nih.gov/43122948/",
);
