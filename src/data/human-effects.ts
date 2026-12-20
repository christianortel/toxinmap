// Educational hazard notes. Pair with the dose, duration and route caveat.
// Source editions, matching rules and checks are documented in docs/HUMAN_EFFECTS.md.
type HumanEffect = { text: string; source: string; url: string };

export const humanEffects: Record<string, HumanEffect> = {};

function note(ids: string, source: string, url: string, text: string) {
  for (const id of ids.split(" ")) humanEffects[id] = { text, source, url };
}

// Substance-specific notes take precedence over the screening tables below.
note(
  "nitroglycerin",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0456.html",
  "Substantial exposure through the skin or lungs can cause a severe headache, dizziness and a drop in blood pressure.",
);
note(
  "1-2-4-trimethylbenzene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0638.html",
  "Breathing concentrated vapor can irritate the airways and cause headaches or drowsiness.",
);
note(
  "hydroquinone",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0338.html",
  "Direct exposure can inflame the surface of the eye, including the cornea.",
);
note(
  "formic-acid",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0296.html",
  "Concentrated liquid can burn skin. Breathing the vapor can irritate the nose and throat.",
);
note(
  "sec-butyl-alcohol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0077.html",
  "High vapor levels can irritate the nose and throat and reduce alertness.",
);
note(
  "butyl-acrylate",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0075.html",
  "Skin contact can trigger allergic dermatitis. Inhaling vapor can irritate the airways and make breathing difficult.",
);
note(
  "m-xylene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0669.html",
  "Inhaling high vapor levels can cause dizziness and drowsiness and make it hard to walk steadily.",
);
note(
  "o-xylene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0668.html",
  "Inhaling high vapor levels can cause dizziness and drowsiness and make it hard to walk steadily.",
);
note(
  "p-xylene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0670.html",
  "Inhaling high vapor levels can cause dizziness and drowsiness and make it hard to walk steadily.",
);
note(
  "bromotrifluoromethane-halon-1301",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0634.html",
  "High airborne concentrations can cause dizziness and disturb the heart’s rhythm. The liquid can cause frostbite.",
);
note(
  "dimethyl-phthalate",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0228.html",
  "Workplace exposures can irritate the eyes and upper airways. Stomach pain is also possible.",
);
note(
  "aluminum-oxide-fibrous-forms",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0021.html",
  "NIOSH describes eye, skin and airway irritation for alpha-alumina. Its guide does not evaluate the specific fibers in each report.",
);
note(
  "osmium-tetroxide",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0473.html",
  "Vapor exposure can cause tearing, impaired vision, coughing and difficulty breathing.",
);
note(
  "tert-butyl-alcohol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0078.html",
  "Concentrated vapor can irritate the nose and throat and cause drowsiness.",
);
note(
  "diaminotoluene-mixed-isomers",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0620.html",
  "Substantial exposure can affect the blood’s ability to carry oxygen. Contact may also inflame the skin.",
);
note(
  "dichlorotetrafluoroethane-cfc-114",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0201.html",
  "Breathing high concentrations can cause suffocation or an irregular heartbeat. Liquid contact can freeze tissue.",
);
note(
  "1-2-dichloroethylene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0195.html",
  "High vapor levels can irritate the eyes and airways and slow activity in the central nervous system.",
);
note(
  "crotonaldehyde",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0157.html",
  "Airborne exposure can irritate the eyes and airways. Animal studies also found more severe lung effects.",
);
note(
  "monochloropentafluoroethane-cfc-115",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0131.html",
  "High airborne concentrations can interfere with breathing, balance and heart rhythm.",
);
note(
  "p-cresol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0156.html",
  "Contact can irritate the skin and eyes. Severe exposure can cause confusion and breathing problems.",
);
note(
  "quinone",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0542.html",
  "Contact can irritate skin and inflame the surface of the eye, including the cornea.",
);
note(
  "dinitrotoluene-mixed-isomers",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0235.html",
  "High exposure can affect the blood and lead to anemia or too little oxygen reaching tissues.",
);
note(
  "p-phenylenediamine",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0495.html",
  "Workplace exposure can trigger asthma. Skin contact can cause an allergic rash.",
);
note(
  "iron-pentacarbonyl",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0345.html",
  "Inhaling vapor can cause a cough, shortness of breath, dizziness or headache.",
);
note(
  "picric-acid",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0515.html",
  "Skin contact can cause an allergic rash and yellow staining. High exposure may affect the kidneys and blood.",
);
note(
  "benzoyl-peroxide",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0052.html",
  "Direct contact can irritate the eyes and cause an allergic skin rash.",
);
note(
  "formamide",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0295.html",
  "Exposure can irritate the skin and eyes. At higher doses, drowsiness and nausea are possible.",
);
note(
  "dichlorofluoromethane-hcfc-21",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0197.html",
  "Breathing high concentrations can disturb heart rhythm or cause suffocation. The liquid can cause frostbite.",
);
note(
  "methyl-hydrazine",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0419.html",
  "Vapor can irritate the airways. Severe exposure can lead to tremors, loss of coordination or seizures.",
);
note(
  "hydrogen-sulfide",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0337.html",
  "Breathing this gas can irritate the eyes and airways. High concentrations can cause unconsciousness or stop breathing.",
);
note(
  "n-hexane",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0322.html",
  "Breathing high levels of vapor can cause dizziness. Nerve damage from exposure can leave hands or feet numb and muscles weak.",
);
note(
  "sulfuric-acid-aerosols",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0577.html",
  "Breathing acid mist can irritate the throat and injure the lungs. Exposure can also erode tooth enamel.",
);
note(
  "hydrochloric-acid-aerosols",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0332.html",
  "Inhaled acid mist can irritate the throat and voice box, causing coughing or choking.",
);
note(
  "formaldehyde",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0293.html",
  "Breathing formaldehyde can cause watery eyes, coughing and wheezing. NIOSH also flags a potential cancer hazard at work.",
);
note(
  "chlorine",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0115.html",
  "Breathing chlorine gas can burn the nose and throat and cause coughing or choking.",
);
note(
  "hydrogen-fluoride",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0334.html",
  "Breathing high concentrations can lead to fluid in the lungs. Direct contact can burn skin and eyes.",
);
note(
  "acetonitrile",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0006.html",
  "Vapor can irritate the nose and throat. Severe exposure can produce chest pain, vomiting or seizures.",
);
note(
  "hydrogen-cyanide",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0333.html",
  "Breathing high concentrations can cause confusion, rapid breathing and respiratory failure.",
);
note(
  "nitric-acid",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0447.html",
  "Breathing concentrated fumes can inflame the airways. Fluid can build up in the lungs even after exposure ends.",
);
note(
  "carbon-disulfide",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0104.html",
  "Inhaling vapor can cause dizziness and headaches. Substantial exposure may damage nerves in the limbs.",
);
note(
  "n-butyl-alcohol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0076.html",
  "Breathing concentrated vapor can cause headache or dizziness. Eye exposure can blur vision.",
);
note(
  "methanol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0397.html",
  "Swallowing methanol or absorbing enough through the skin or lungs can damage the optic nerve and cause blindness.",
);
note(
  "toluene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0619.html",
  "Breathing concentrated vapor can affect the nervous system, causing dizziness, headache or confusion.",
);
note(
  "ammonia",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0028.html",
  "Breathing ammonia gas irritates the eyes and throat. At high concentrations it can cause wheezing and fluid buildup in the lungs.",
);
note(
  "styrene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0571.html",
  "Breathing concentrated vapor can irritate the eyes and airways and cause dizziness or confusion.",
);
note(
  "ethylene-glycol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0272.html",
  "Swallowing this liquid can cause vomiting and abdominal pain. Severe poisoning can cause seizures.",
);
note(
  "acetaldehyde",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0001.html",
  "Concentrated vapor can irritate the eyes and airways. Lung injury may appear after exposure ends.",
);
note(
  "cyclohexane",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0163.html",
  "Breathing concentrated vapor can irritate the airways and cause drowsiness or loss of consciousness.",
);
note(
  "methyl-isobutyl-ketone",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0326.html",
  "Inhaling high levels can cause a headache or loss of consciousness. Skin contact can cause dermatitis.",
);
note(
  "aluminum-fume-or-dust",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0022.html",
  "Breathing aluminum particles can irritate the airways. Dust can also irritate the eyes and skin.",
);
note(
  "phenol",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0493.html",
  "Exposure can irritate the eyes and airways. At high doses, the liver and kidneys may also be affected.",
);
note(
  "chromium",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0141.html",
  "NIOSH identifies eye and skin irritation from chromium metal. This entry does not identify a release of hexavalent chromium.",
);
note(
  "ethylbenzene",
  "CDC · NIOSH",
  "https://www.cdc.gov/niosh/npg/npgd0264.html",
  "Breathing concentrated vapor can cause a headache and impair alertness. Contact can irritate the skin and eyes.",
);
note(
  "antimony antimony-compounds antimony-and-antimony-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water with high antimony levels over time may raise cholesterol or lower blood sugar. The amount dissolved in water matters.",
);
note(
  "arsenic arsenic-compounds arsenic-and-arsenic-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water with elevated arsenic over many years can damage skin and blood vessels and increase cancer risk. The report does not specify the form in water.",
);
note(
  "barium barium-compounds barium-and-barium-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water containing too much barium over many years can raise blood pressure. Exposure depends on how much dissolves in water.",
);
note(
  "cadmium cadmium-compounds cadmium-and-cadmium-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Long-term exposure to elevated cadmium in drinking water can damage the kidneys. The concentration in water determines the dose from each glass.",
);
note(
  "copper copper-compounds copper-and-copper-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water high in copper can upset the stomach. Over time, high intake can damage the liver or kidneys.",
);
note(
  "cyanide-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Long-term exposure to high levels of free cyanide in drinking water can affect nerves and the thyroid. This category covers multiple forms.",
);
note(
  "selenium selenium-compounds selenium-and-selenium-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Too much selenium in drinking water over time can cause hair or nail loss and numbness in the fingers or toes.",
);
note(
  "thallium thallium-compounds thallium-and-thallium-compounds",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Long-term exposure to high thallium levels in drinking water may cause hair loss and damage the liver or kidneys.",
);
note(
  "xylene-mixed-isomers",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water with high levels of xylenes over many years may damage the nervous system. This entry groups several forms of xylene.",
);
note(
  "sodium-nitrite",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "High nitrite levels in drinking water can cause serious breathing problems in babies younger than six months.",
);
note(
  "hfpo-da",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "EPA identifies the liver, kidneys and immune system as concerns for long-term exposure to this GenX chemical in drinking water.",
);
note(
  "vinyl-chloride",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water containing elevated vinyl chloride over many years can increase cancer risk.",
);
note(
  "trichloroethylene",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Long-term exposure to elevated trichloroethylene in drinking water can affect the liver and increase cancer risk.",
);
note(
  "lead lead-compounds lead-and-lead-compounds",
  "CDC · Lead exposure",
  "https://www.cdc.gov/lead-prevention/symptoms-complications/index.html",
  "Children who breathe in or swallow lead dust can suffer lasting damage to the developing brain, affecting attention and learning.",
);
note(
  "zinc-compounds",
  "ATSDR · Zinc",
  "https://www.atsdr.cdc.gov/toxguides/toxguide-60.pdf#page=2",
  "Swallowing a large dose of zinc can cause cramps and vomiting. Chronic high intake can reduce copper absorption and affect blood cells.",
);
note(
  "zinc-fume-or-dust",
  "ATSDR · Zinc",
  "https://www.atsdr.cdc.gov/ToxProfiles/tp60.pdf#page=32",
  "Breathing high levels of zinc fumes, especially zinc oxide, can cause metal fume fever with chills, cough and shortness of breath.",
);
note(
  "manganese manganese-compounds manganese-and-manganese-compounds",
  "ATSDR · Manganese",
  "https://www.atsdr.cdc.gov/toxguides/toxguide-151.pdf#page=2",
  "Breathing high levels of manganese dust can harm the nervous system. Long-term exposure can cause tremors and difficulty walking.",
);
note(
  "chromium-compounds chromium-and-chromium-compounds",
  "OSHA · Hexavalent chromium",
  "https://www.osha.gov/hexavalent-chromium/health-effects",
  "Breathing hexavalent chromium at work can increase lung cancer risk. This broad category does not tell us how much, if any, was hexavalent.",
);
note(
  "nickel nickel-compounds nickel-and-nickel-compounds",
  "ATSDR · Nickel",
  "https://atsdr.cdc.gov/ToxProfiles/tp15.pdf#page=116",
  "Contact with nickel compounds can trigger an itchy rash in people with a nickel allergy. The form and amount reaching skin matter.",
);
note(
  "vanadium vanadium-compounds",
  "ATSDR · Vanadium",
  "https://www.atsdr.cdc.gov/ToxProfiles/tp58.pdf#page=25",
  "One form, vanadium pentoxide, can cause a cough lasting days after inhalation. The report alone cannot establish that exposure.",
);
note(
  "carbonyl-sulfide",
  "ATSDR · Carbonyl sulfide",
  "https://www.atsdr.cdc.gov/toxguides/toxguide-114-carbonyl_sulfide.pdf#page=2",
  "Animal studies found changes in movement and grip strength after exposure. Evidence about nervous system effects in people is limited.",
);
note(
  "certain-glycol-ethers",
  "EPA · Glycol ethers",
  "https://19january2021snapshot.epa.gov/sites/static/files/2016-09/documents/glycol-ethers.pdf#page=1",
  "Some glycol ethers can affect the blood and nervous system after prolonged exposure. Effects depend on the specific solvent and dose.",
);
note(
  "asbestos-friable",
  "WHO · Asbestos",
  "https://www.who.int/teams/environment-climate-change-and-health/chemical-safety-and-health/health-impacts/chemicals/asbestos",
  "Breathing airborne asbestos fibers can scar the lungs and cause cancer, including mesothelioma. Exposure depends on fibers in the air.",
);
note(
  "polychlorinated-biphenyls",
  "EPA · PCBs",
  "https://www.epa.gov/pcbs/health-effects-pcbs",
  "Animal studies link PCB exposure to impaired immunity and changes in reproduction and development. Different mixtures can have different effects.",
);
note(
  "polycyclic-aromatic-compounds",
  "EPA · PAHs",
  "https://www.epa.gov/sites/default/files/2015-06/documents/volume2.pdf#page=235",
  "Certain mixtures of polycyclic aromatic hydrocarbons have been linked to lung and skin cancer in workers. The mix and exposure route matter.",
);
note(
  "benzene",
  "CDC · Benzene",
  "https://www.cdc.gov/chemical-emergencies/chemical-fact-sheets/benzene.html",
  "Long-term exposure can damage bone marrow and cause anemia. Breathing high levels over time can cause leukemia.",
);
note(
  "phosphorus-yellow-or-white",
  "ATSDR · White phosphorus",
  "https://www.atsdr.cdc.gov/toxfaqs/tfacts103.pdf#page=2",
  "Burning white phosphorus can cause severe skin burns on contact. Enough exposure can also damage the liver, heart or kidneys.",
);
note(
  "diisononyl-phthalates-dinp",
  "EPA · DINP",
  "https://www.epa.gov/assessing-and-managing-chemicals-under-tsca/risk-evaluation-diisononyl-phthalate-12-benzene",
  "Exposure to enough DINP can harm the liver and affect development of the male reproductive system. EPA also identifies cancer concerns at higher exposures.",
);
note(
  "dioxin-and-dioxin-like-compounds",
  "WHO · Dioxins",
  "https://www.who.int/news-room/fact-sheets/detail/dioxins-and-their-effects-on-human-health",
  "Most exposure comes through food. Dioxins can affect development, immunity and reproduction. One form, TCDD, is a known human carcinogen.",
);
note(
  "pfos",
  "ATSDR · PFAS",
  "https://www.atsdr.cdc.gov/pfas/about/health-effects.html",
  "Studies associate higher PFOS exposure with increased cholesterol and a weaker antibody response to some vaccines. An association alone cannot establish cause.",
);
note(
  "pfoa",
  "ATSDR · PFAS",
  "https://www.atsdr.cdc.gov/pfas/about/health-effects.html",
  "Studies link higher PFOA exposure with higher cholesterol and increased rates of kidney and testicular cancers. These findings describe groups.",
);
note(
  "pfhxs",
  "ATSDR · PFAS",
  "https://www.atsdr.cdc.gov/pfas/about/health-effects.html",
  "Studies link PFHxS exposure to changes in liver enzymes and a weaker antibody response to some vaccines. The evidence concerns groups of people.",
);
note(
  "pfna",
  "ATSDR · PFAS",
  "https://www.atsdr.cdc.gov/pfas/about/health-effects.html",
  "Studies have found an association between PFNA exposure and higher cholesterol. They cannot establish what caused a change in one person.",
);
note(
  "pfda",
  "ATSDR · PFAS",
  "https://www.atsdr.cdc.gov/pfas/about/health-effects.html",
  "Studies associate PFDA exposure with higher cholesterol and a weaker antibody response to some vaccines. The findings concern groups of people.",
);
note(
  "pfba",
  "EPA · IRIS",
  "https://iris.epa.gov/static/pdfs/0701_summary.pdf#page=2",
  "Animal studies found changes in the liver and thyroid after PFBA exposure. Evidence in people was too limited to draw firm conclusions.",
);
note(
  "nitrate-compounds-aqueous",
  "EPA · Nitrate in water",
  "https://www.epa.gov/system/files/documents/2024-04/syr4-health-effects-support-document_508.pdf#page=178",
  "High nitrate levels in drinking water can reduce the blood’s ability to carry oxygen. Infants are especially vulnerable.",
);
note(
  "mercury",
  "EPA · Mercury",
  "https://www.epa.gov/mercury/health-effects-exposures-mercury",
  "Breathing mercury vapor can harm the nervous system. High exposures may also damage the kidneys.",
);
note(
  "mercury-and-mercury-compounds mercury-compounds",
  "EPA · Mercury",
  "https://www.epa.gov/mercury/health-effects-exposures-mercury",
  "The form matters. Methylmercury in food can harm a developing brain, while inorganic mercury compounds can damage kidneys. The report does not identify a dose.",
);
note(
  "silver silver-and-silver-compounds silver-compounds",
  "ATSDR · Silver",
  "https://www.atsdr.cdc.gov/toxfaqs/tfacts146.pdf#page=1",
  "Long-term exposure to high silver levels can turn skin and other tissues blue-gray, a condition called argyria.",
);
note(
  "beryllium beryllium-compounds beryllium-and-beryllium-compounds",
  "OSHA · Beryllium",
  "https://www.osha.gov/beryllium/rulemaking/faq",
  "Breathing airborne beryllium can trigger a chronic inflammatory lung disease in susceptible people. Workplace exposure is also linked to lung cancer.",
);
note(
  "cobalt cobalt-compounds cobalt-and-cobalt-compounds",
  "ATSDR · Cobalt",
  "https://www.atsdr.cdc.gov/toxprofiles/tp33-c1.pdf#page=5",
  "Workers who breathed cobalt dust over long periods reported coughing and wheezing. Studies also found reduced lung function.",
);
note(
  "strychnine-and-salts",
  "CDC · Strychnine",
  "https://www.cdc.gov/chemical-emergencies/chemical-fact-sheets/strychnine.html",
  "Swallowing a toxic dose of strychnine can cause painful muscle spasms and prevent normal breathing.",
);
note(
  "diisocyanates",
  "OSHA · Isocyanates",
  "https://www.osha.gov/isocyanates",
  "Breathing isocyanates at work can trigger asthma. Contact can also irritate the skin.",
);
note(
  "atrazine",
  "EPA · Drinking water",
  "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations",
  "Drinking water with elevated atrazine over many years may affect the cardiovascular or reproductive system.",
);
note(
  "pfbs potassium-perfluorobutane-sulfonate",
  "EPA · PFBS",
  "https://cfpub.epa.gov/ncea/pprtv/documents/PotassiumPerfluorobutaneSulfonate.pdf#page=86",
  "Animal studies of oral exposure to PFBS and its potassium salt raise concerns about effects on the thyroid, kidneys and development.",
);
note(
  "hexafluoropropylene-oxide-dimer-acid-ammonium-salt",
  "EPA · GenX chemicals",
  "https://www.epa.gov/system/files/documents/2021-10/genx-chemicals-toxicity-assessment_tech-edited_oct-21-508.pdf#page=89",
  "In studies of this GenX chemical and its related acid, animals exposed by mouth showed changes in the liver.",
);
note(
  "pfhxa",
  "EPA · IRIS",
  "https://iris.epa.gov/static/pdfs/0704tr.pdf#page=14",
  "Animal studies of oral PFHxA exposure found effects on development and changes in the liver. Evidence differs by exposure route.",
);
note(
  "ethylene",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0475.htm",
  "Inhaling high levels of ethylene can cause dizziness or drowsiness. The gas can displace oxygen in enclosed spaces.",
);
note(
  "propylene",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0559.htm",
  "Breathing concentrated propylene can cause drowsiness or loss of consciousness. In enclosed spaces it can also displace oxygen.",
);
note(
  "peracetic-acid",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics1031.htm",
  "Concentrated vapor can burn the eyes and airways. High exposure may cause fluid buildup in the lungs.",
);
note(
  "bromochlorodifluoromethane-halon-1211",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0635.htm",
  "High airborne concentrations can cause drowsiness or loss of consciousness. Liquid contact can freeze tissue.",
);
note(
  "creosote",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0572.htm",
  "Breathing creosote vapor can cause coughing or shortness of breath. Contact may irritate the eyes.",
);
note(
  "chloroacetic-acid",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0235.htm",
  "Inhaling the acid can make breathing difficult. Direct contact can severely burn the eyes.",
);
note(
  "1-chloro-1-1-difluoroethane-hcfc-142b",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0643.htm",
  "Breathing high concentrations can cause drowsiness or suffocation.",
);
note(
  "butyraldehyde",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics0403.htm",
  "Inhaled vapor can cause a cough or sore throat. Contact can cause painful red eyes.",
);
note(
  "cumene-hydroperoxide",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0761.htm",
  "Inhaling vapor or mist can cause coughing and difficulty breathing. Symptoms may appear after exposure ends.",
);
note(
  "benzal-chloride",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics0101.htm",
  "Vapor can irritate the throat and lead to coughing or labored breathing.",
);
note(
  "2-nitrophenol",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics0523.htm",
  "Swallowing enough of this substance can impair the blood’s ability to carry oxygen. Skin or eye contact may cause irritation.",
);
note(
  "isobutyraldehyde",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0902.htm",
  "Breathing concentrated vapor can cause a burning throat, headache and dizziness.",
);
note(
  "methyl-chlorocarbonate",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1110.htm",
  "Vapor exposure can cause breathing problems after a delay. Direct contact can cause severe eye burns.",
);
note(
  "2-2-dichloro-1-1-1-trifluoroethane-hcfc-123",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1343.htm",
  "High levels in air can cause confusion, sleepiness and loss of consciousness.",
);
note(
  "benzoyl-chloride",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1015.htm",
  "Vapor can irritate the throat and cause shortness of breath. Contact can severely burn the eyes.",
);
note(
  "methylene-bromide",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics0354.htm",
  "Breathing concentrated vapor may cause dizziness and headache. Severe exposure can lead to unconsciousness.",
);
note(
  "quinoline",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics0071.htm",
  "Exposure can irritate eyes and skin. Repeated exposure over time may affect the liver.",
);
note(
  "1-1-dichloro-1-fluoroethane-hcfc-141b",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1712.htm",
  "Breathing high concentrations can lead to drowsiness, confusion or loss of consciousness.",
);
note(
  "4-nitrophenol",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0066.htm",
  "Breathing a high dose can cause headache, confusion and blue discoloration of the lips or skin.",
);
note(
  "piperonyl-butoxide",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1347.htm",
  "Swallowing this substance can cause vomiting and diarrhea.",
);
note(
  "boron-trichloride",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics0616.htm",
  "Breathing concentrated gas can injure the airways. Direct eye exposure can cause deep burns and loss of vision.",
);
note(
  "nitrilotriacetic-acid-trisodium-salt",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1240.htm",
  "Breathing dust can cause a cough and shortness of breath. Contact can severely burn the eyes.",
);
note(
  "brucine",
  "ILO · WHO",
  "https://inchem.org/documents/icsc/icsc/eics1017.htm",
  "Swallowing a toxic dose affects the nervous system and can cause seizures and respiratory paralysis.",
);
note(
  "ethyl-chloroformate",
  "ILO · WHO",
  "https://www.inchem.org/documents/icsc/icsc/eics1025.htm",
  "Inhaled vapor can cause a burning throat and difficulty breathing. Symptoms may be delayed.",
);

note(
  "benzo-g-h-i-perylene",
  "EPA · IRIS (1990)",
  "https://iris.epa.gov/ChemicalLanding/%26substance_nmbr%3D461",
  "EPA’s 1990 assessment found too little evidence to classify this compound’s cancer hazard in humans. The review could not establish safety.",
);
note(
  "phenanthrene",
  "EPA · IRIS (1990)",
  "https://iris.epa.gov/ChemicalLanding/%26substance_nmbr%3D0459",
  "EPA’s 1990 review lacked human data and found the animal studies insufficient to classify cancer hazard. The question remained open.",
);
note(
  "diallate",
  "EPA · Diallate review",
  "https://www3.epa.gov/pesticides/chem_search/cleared_reviews/csr_PC-078801_15-Mar-77_001.pdf#page=3",
  "Studies in rats and mice found more tumors in some groups exposed to diallate. These experiments cannot establish cancer risk for a person living nearby.",
);
note(
  "ethylenebisdithiocarbamic-acid-salts-and-esters",
  "EPA · EBDC review",
  "https://www3.epa.gov/pesticides/endanger/litstatus/effects/redleg-frog/mancozeb-maneb/determination-doc.pdf#page=21",
  "Some fungicides in this group, including mancozeb, can break down to ethylene thiourea. EPA identifies effects on thyroid function as a concern.",
);
note(
  "trans-1-4-dichloro-2-butene",
  "NTP · Toxicology review",
  "https://ntp.niehs.nih.gov/sites/default/files/ntp/htdocs/chem_background/exsumpdf/trans-1%2C4-dichloro-2-but_508.pdf#page=17",
  "Rats exposed to very high vapor levels of a mixture dominated by this form had difficulty breathing. The study cannot establish a local human dose.",
);
note(
  "3-chloropropionitrile",
  "NJ Department of Health",
  "https://nj.gov/health/eoh/rtkweb/documents/fs/2711.pdf#page=1",
  "Breathing the vapor can irritate the airways, causing coughing or wheezing. The chemical can also pass through skin.",
);
note(
  "thiosemicarbazide",
  "Animal study · PubMed",
  "https://pubmed.ncbi.nlm.nih.gov/6265841/",
  "Researchers used thiosemicarbazide to induce seizures in mice. This experiment cannot establish the likelihood of seizures in people at environmental exposures.",
);
note(
  "hexabromocyclododecane",
  "EPA · HBCD",
  "https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P10104B5.TXT",
  "Animal studies found that HBCD exposure could alter thyroid function. The effect in any person depends on exposure and remains uncertain.",
);
note(
  "triglycidyl-isocyanurate",
  "Worker study · PubMed",
  "https://pubmed.ncbi.nlm.nih.gov/21041841/",
  "Researchers documented occupational asthma in six workers exposed to fumes from heated material. Exposure conditions matter.",
);
note(
  "nonylphenol-ethoxylates",
  "EPA · Pesticide review",
  "https://www.epa.gov/sites/default/files/2015-04/documents/nonylpheny.pdf#page=5",
  "Studies of repeated oral exposure to some shorter-chain forms identified effects on the liver and kidneys. The category includes different forms.",
);
note(
  "nonylphenol",
  "Rat study · EPA HERO",
  "https://hero.epa.gov/reference/1310310/",
  "A two-generation rat study found liver changes at the highest oral dose tested. Animal findings alone cannot tell us what effects people will experience.",
);
note(
  "ammonium-perfluorooctanoate",
  "EPA · PFOA and salts",
  "https://www.epa.gov/system/files/documents/2024-05/final-human-health-toxicity-assessment-pfoa.pdf",
  "EPA assesses this ammonium salt alongside PFOA. Its review identifies potential liver damage from PFOA exposure, depending on dose.",
);
note(
  "potassium-perfluorooctanesulfonate",
  "EPA · PFOS and salts",
  "https://www.epa.gov/system/files/documents/2024-05/final-human-health-toxicity-assessment-pfos.pdf#page=120",
  "EPA assesses this potassium salt alongside PFOS. Animal studies found liver changes, with the severity varying by dose.",
);

// Generated tables follow. See scripts/etl/build-human-effects.py.
note(
  "ethylidene-dichloride",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 1,1-Dichloroethane as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "1-3-dichloro-2-propanol",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 1,3-Dichloro-2-propanol (1,3-DCP) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "1-3-propane-sultone",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 1,3-Propane sultone as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "1-4-dichloro-2-butene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 1,4-Dichloro-2-butene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "alpha-naphthylamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 1-Naphthylamine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "2-2-bis-bromomethyl-1-3-propanediol",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2,2-Bis(bromomethyl)-1,3-propanediol as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "2-4-6-trichlorophenol",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2,4,6-Trichlorophenol as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "2-4-diaminotoluene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2,4-Diaminotoluene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "2-6-xylidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2,6-Xylidine (2,6-Dimethylaniline) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "2-acetylaminofluorene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2-Acetylaminofluorene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "propyleneimine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2-Methylaziridine (Propyleneimine) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "beta-naphthylamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 2-Naphthylamine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "3-3-dichlorobenzidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 3,3'-Dichlorobenzidine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "3-3-dichlorobenzidine-dihydrochloride",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 3,3'-Dichlorobenzidine dihydrochloride as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "3-3-dimethoxybenzidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 3,3'-Dimethoxybenzidine (o-Dianisidine) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "3-3-dimethylbenzidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 3,3'-Dimethylbenzidine (ortho-Tolidine) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "3-chloro-2-methyl-1-propene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 3-Chloro-2-methylpropene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "4-4-diaminodiphenyl-ether",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 4,4'-Diaminodiphenyl ether (4,4'-Oxydianiline) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "4-aminobiphenyl",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 4-Aminobiphenyl (4-aminodiphenyl) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "4-dimethylaminoazobenzene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists 4-Dimethylaminoazobenzene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "acetamide",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Acetamide as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "amitrole",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Amitrole as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "c-i-solvent-yellow-34",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Auramine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "benzoic-trichloride",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Benzotrichloride as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "catechol",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Catechol as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "chloromethyl-methyl-ether",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Chloromethyl methyl ether (technical grade) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "cupferron",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Cupferron as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "diepoxybutane",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Diepoxybutane as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "diethyl-sulfate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Diethyl sulfate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "diglycidyl-resorcinol-ether",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Diglycidyl resorcinol ether (DGRE) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "dihydrosafrole",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Dihydrosafrole as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "dimethyl-sulfate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Dimethyl sulfate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "dimethylcarbamoyl-chloride",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Dimethylcarbamoyl chloride as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "phenytoin",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Diphenylhydantoin (Phenytoin) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "ethyl-acrylate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Ethyl acrylate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "ethyleneimine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Ethyleneimine (Aziridine) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "glycidol",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Glycidol as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "hydrazine-sulfate-1-1",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Hydrazine sulfate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "1-2-diphenylhydrazine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Hydrazobenzene (1,2-Diphenylhydrazine) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "isoprene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Isoprene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "methyl-acrylate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Methyl acrylate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "methyl-iodide",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Methyl iodide as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "methyleugenol",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Methyleugenol as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "molybdenum-trioxide",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Molybdenum trioxide as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-methylolacrylamide",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Methylolacrylamide as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitroso-n-ethylurea",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitroso-N-ethylurea as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitroso-n-methylurea",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitroso-N-methylurea as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitrosodi-n-butylamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitrosodi-n-butylamine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitrosodiethylamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitrosodiethylamine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitrosodiphenylamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitrosodiphenylamine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitrosomethylvinylamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitrosomethylvinylamine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "n-nitrosopiperidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists N-Nitrosopiperidine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "nitrilotriacetic-acid",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Nitrilotriacetic acid as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "nitromethane",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Nitromethane as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "parathion",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Parathion as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "phenolphthalein",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Phenolphthalein as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "potassium-bromate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Potassium bromate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "safrole",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Safrole as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "tetrafluoroethylene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Tetrafluoroethylene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "thioacetamide",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Thioacetamide as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "thiourea",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Thiourea as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "tris-1-3-dichloro-2-propyl-phosphate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Tris(1,3-dichloro-2-propyl) phosphate (TDCPP) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "tris-2-3-dibromopropyl-phosphate",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Tris(2,3-dibromopropyl)phosphate as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "trypan-blue",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Trypan blue (commercial grade) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "urethane",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Urethane (Ethyl carbamate) as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "vinyl-fluoride",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists Vinyl fluoride as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "o-anisidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists o-Anisidine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "1-2-phenylenediamine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists o-Phenylenediamine and its salts as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "sodium-o-phenylphenoxide",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists o-Phenylphenate, sodium as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "o-toluidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists o-Toluidine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "o-toluidine-hydrochloride",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists o-Toluidine hydrochloride as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "4-aminoazobenzene",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists p-Aminoazobenzene as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "p-cresidine",
  "California · OEHHA",
  "https://oehha.ca.gov/proposition-65/proposition-65-list",
  "California lists p-Cresidine as a cancer hazard. Individual risk depends on dose, exposure route and duration.",
);
note(
  "diuron n-n-dimethylaniline",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on blood cells or clotting and the immune system. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chlorimuron-ethyl",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on blood cells or clotting and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "benfluralin diphenylamine",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on blood cells or clotting, the liver, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-6-dinitrotoluene alachlor bis-2-chloro-1-methylethyl-ether linuron p-nitroaniline",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-phenylphenol aluminum-phosphide bis-2-chloroethyl-ether bisphenol-a-bpa dichlorodifluoromethane-cfc-12 phosphine sodium-azide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "benomyl dinitrobutyl-phenol",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-3-butadiene 2-methoxyethanol dimethylamine-dicamba",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development and reproduction. Evidence can vary by dose, exposure route and duration.",
);
note(
  "malononitrile tetracycline-hydrochloride",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "aldrin chlordane",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "nicotine-and-salts",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development for some forms in this group. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-d trifluralin",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, blood cells or clotting, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "captan",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, muscles and bones, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "warfarin-and-salts",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, reproduction, and blood cells or clotting for some forms in this group. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-ethoxyethanol simazine triphenyltin-hydroxide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, reproduction, and blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "lithium-carbonate potassium-dimethyldithiocarbamate potassium-n-methyldithiocarbamate propargite sodium-dicamba sodium-dimethyldithiocarbamate tetrabromobisphenol-a",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, reproduction, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "maneb",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, reproduction, and hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-db",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, reproduction, and the heart and blood vessels. Evidence can vary by dose, exposure route and duration.",
);
note(
  "carbon-tetrachloride hexachlorobenzene pentachlorophenol thiophanate-methyl",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, reproduction, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "folpet",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the digestive tract, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "fluometuron",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the immune system, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "acifluorfen-sodium-salt",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the kidneys, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "thiabendazole",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the liver, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "phenothrin",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the liver, and hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "propiconazole",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the liver, and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-mercaptobenzothiazole",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development, the liver, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-d-2-ethylhexyl-ester bromoxynil bromoxynil-octanoate chloroethane dibutyl-phthalate metham-sodium",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on growth and development. Evidence can vary by dose, exposure route and duration.",
);
note(
  "polybrominated-biphenyls",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on hormone regulation for some forms in this group. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-bromo-1-bromomethyl-1-3-propanedicarbonitrile ethylene-thiourea zineb",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "sodium-fluoroacetate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on reproduction and the heart and blood vessels. Evidence can vary by dose, exposure route and duration.",
);
note(
  "di-2-ethylhexyl-phthalate myclobutanil",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on reproduction and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "m-dinitrobenzene propanil",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on reproduction, blood cells or clotting, and the immune system. Evidence can vary by dose, exposure route and duration.",
);
note(
  "pronamide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on reproduction, the liver, and hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chlorobenzene lindane methoxone",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on reproduction, the liver, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-dibromo-3-chloropropane methoxychlor n-methyl-2-pyrrolidone",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on reproduction. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chlorobenzilate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the digestive tract and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "3-iodo-2-propynyl-butylcarbamate dipotassium-endothall",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-dinitrophenol",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the eyes and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "allylamine pentachlorobenzene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the heart and blood vessels, the liver, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-3-chloroallyl-3-5-7-triaza-1-azoniaadamantane-chloride",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the heart and blood vessels. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-dichlorophenol aniline bis-tributyltin-oxide p-chloroaniline",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the immune system. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chlorodifluoromethane-hcfc-22 cumene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the kidneys and hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chlorothalonil",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the kidneys and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "biphenyl dazomet hexachloro-1-3-butadiene triclopyr-triethylammonium-salt",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "oxadiazon propachlor",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-4-trichlorobenzene 1-3-dichlorobenzene hydrazine pendimethalin quintozene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver and hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "fomesafen",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver and metabolism. Evidence can vary by dose, exposure route and duration.",
);
note(
  "4-4-methylenedianiline",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver and the eyes. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chlorophenols",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver and the immune system for some forms in this group. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-dichlorobenzene 1-2-dichloroethane 2-4-5-trichlorophenol allyl-alcohol cyclohexanol mecoprop propargyl-alcohol tribenuron-methyl",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "cyfluthrin",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver, the kidneys, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "metribuzin octachlorostyrene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver, the kidneys, and hormone regulation. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-1-2-2-tetrachloroethane 1-1-dimethylhydrazine 1-3-phenylenediamine 2-nitropropane 4-4-methylenebis-2-chloroaniline ametryn anthracene furan n-nitrosodi-n-propylamine nitrapyrin oxyfluorfen picloram pyridine vinylidene-chloride",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "nitrobenzene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "methyl-isocyanate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "benzyl-chloride epichlorohydrin ozone",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and the eyes. Evidence can vary by dose, exposure route and duration.",
);
note(
  "trichlorofluoromethane-cfc-11",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and the heart and blood vessels. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chloroprene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and the immune system. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-3-dichloropropene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "boron-trifluoride",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-4-dioxane",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, growth and development, and blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "acrylic-acid",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, growth and development, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "propylene-oxide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, growth and development, and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "isopropyl-alcohol",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, growth and development, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "chloroform",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, growth and development, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-dibromoethane",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, reproduction, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-3-dichloropropylene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, the digestive tract, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "acrolein",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, the digestive tract, and the eyes. Evidence can vary by dose, exposure route and duration.",
);
note(
  "hexachlorocyclopentadiene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, the kidneys, and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "n-n-dimethylformamide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, the liver, and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-3-trichloropropane",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, the liver, and the immune system. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-methyllactonitrile phthalic-anhydride",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways, the liver, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-butylene-oxide bis-chloromethyl-ether chloropicrin diethanolamine fluorine maleic-anhydride methyl-methacrylate paraquat-dichloride phosgene propionaldehyde titanium-tetrachloride toluene-2-4-diisocyanate toluene-2-6-diisocyanate toluene-diisocyanate-mixed-isomers vinyl-acetate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the lungs and airways. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-dimethylphenol methyl-parathion thiodicarb",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "m-cresol o-cresol s-s-s-tributyltrithiophosphate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "bifenthrin decabromodiphenyl-oxide dimethoate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and growth and development. Evidence can vary by dose, exposure route and duration.",
);
note(
  "methiocarb",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and muscles and bones. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-bromopropane acrylamide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and reproduction. Evidence can vary by dose, exposure route and duration.",
);
note(
  "triethylamine",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and the eyes. Evidence can vary by dose, exposure route and duration.",
);
note(
  "toxaphene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and the immune system. Evidence can vary by dose, exposure route and duration.",
);
note(
  "ethylene-oxide",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-1-2-trichloroethane benzidine chloromethane hydramethylnon methacrylonitrile permethrin",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "cresol-mixed-isomers dimethylamine",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system and the lungs and airways. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-dinitrotoluene dichloromethane thiram triadimefon",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, blood cells or clotting, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "triallate",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, growth and development, and blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "carbofuran dicamba heptachlor pentobarbital-sodium",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, growth and development, and reproduction. Evidence can vary by dose, exposure route and duration.",
);
note(
  "carbaryl",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, growth and development, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "hexachlorophene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the digestive tract, and the eyes. Evidence can vary by dose, exposure route and duration.",
);
note(
  "paraldehyde",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the heart and blood vessels, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "acetophenone",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the heart and blood vessels, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-1-1-trichloroethane",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the liver, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-1-1-2-tetrachloroethane hexachloroethane methyl-tert-butyl-ether tetrachlorvinphos",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the liver, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-2-dichloropropane bromine",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the lungs and airways, and blood cells or clotting. Evidence can vary by dose, exposure route and duration.",
);
note(
  "naphthalene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the lungs and airways, and body weight. Evidence can vary by dose, exposure route and duration.",
);
note(
  "acrylonitrile chlorine-dioxide malathion tetrachloroethylene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the lungs and airways, and growth and development. Evidence can vary by dose, exposure route and duration.",
);
note(
  "bromomethane",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the lungs and airways, and the digestive tract. Evidence can vary by dose, exposure route and duration.",
);
note(
  "sulfuryl-fluoride",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the lungs and airways, and the kidneys. Evidence can vary by dose, exposure route and duration.",
);
note(
  "1-4-dichlorobenzene",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system, the lungs and airways, and the liver. Evidence can vary by dose, exposure route and duration.",
);
note(
  "2-4-dithiobiuret 2-methylpyridine 4-6-dinitro-o-cresol acephate aldicarb allyl-chloride bendiocarb diazinon dichlorvos dicyclopentadiene ethoprop fluorouracil freon-113-cfc-113 naled pentachloroethane propoxur",
  "EPA · TRI-CHIP (2017)",
  "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html",
  "EPA flags possible effects on the nervous system. Evidence can vary by dose, exposure route and duration.",
);
