// server/services/disasterService.js
// Static disaster intel + dynamic zip scoring engine

const DISASTER_INTEL = [
  {
    id: "d1",
    type: "Wildfire",
    severity: "CRITICAL",
    title: "LA Palisades & Eaton Wildfire Recovery",
    description: "Massive rebuilding effort underway across Pacific Palisades, Altadena, and Pasadena. Thousands of structures destroyed. Contractors needed for debris removal, rebuilding, roofing, electrical rewiring, and landscaping restoration.",
    zips: ["90272", "91001", "91103", "91106", "91107", "91011", "90049"],
    region: "Los Angeles",
    trades: ["Roofing", "General/Framing", "Electrical"],
    urgency: "Immediate",
    date: "2025-01",
    icon: "🔥",
    color: "#e85a2a",
    leads_potential: "500+",
    score_boost: 40,
  },
  {
    id: "d2",
    type: "Flooding",
    severity: "HIGH",
    title: "Sacramento Valley Winter Flood Damage",
    description: "Extended atmospheric river events caused flooding in Sacramento and surrounding communities. Homeowners and property managers need water damage repair, foundation work, and landscaping restoration.",
    zips: ["95814", "95815", "95820", "95832", "95610", "95662", "95673"],
    region: "Sacramento",
    trades: ["General/Framing", "Plumbing/Mechanical", "Landscaping"],
    urgency: "Active",
    date: "2025-02",
    icon: "🌊",
    color: "#2a7ae8",
    leads_potential: "200+",
    score_boost: 25,
  },
  {
    id: "d3",
    type: "Wind Storm",
    severity: "HIGH",
    title: "Bay Area Wind Storm — Tree & Roof Damage",
    description: "Series of atmospheric river events caused tree falls, roof damage, and power outages across Marin, Sonoma, and Alameda counties. Strong demand for roofing crews and landscape repair.",
    zips: ["94901", "94930", "94952", "94403", "94501", "94577", "94520"],
    region: "SF Bay Area",
    trades: ["Roofing", "Landscaping", "Electrical"],
    urgency: "Active",
    date: "2025-03",
    icon: "🌬️",
    color: "#7a5ae8",
    leads_potential: "150+",
    score_boost: 20,
  },
  {
    id: "d4",
    type: "Drought Rehab",
    severity: "MEDIUM",
    title: "Central Valley Landscape Rehab — Water Restrictions Lifted",
    description: "Following drought emergency lift, property owners and municipalities are rushing to restore landscaping, irrigation systems, and green spaces across Fresno and Tulare counties.",
    zips: ["93701", "93702", "93711", "93720", "93650"],
    region: "Fresno",
    trades: ["Landscaping", "Plumbing/Mechanical"],
    urgency: "Ongoing",
    date: "2025-01",
    icon: "🌵",
    color: "#e8c02a",
    leads_potential: "100+",
    score_boost: 12,
  },
  {
    id: "d5",
    type: "Earthquake",
    severity: "MEDIUM",
    title: "Inland Empire Seismic Activity — Structural Inspections",
    description: "Multiple 4.0+ tremors in San Bernardino and Riverside counties prompting insurance-driven structural inspections and foundation repair. GCs and electrical contractors in high demand.",
    zips: ["92408", "92410", "92501", "92503", "92507"],
    region: "Other",
    trades: ["General/Framing", "Electrical", "Plumbing/Mechanical"],
    urgency: "Ongoing",
    date: "2025-02",
    icon: "⚡",
    color: "#e8a02a",
    leads_potential: "80+",
    score_boost: 10,
  },
  {
    id: "d6",
    type: "Wildfire Prep",
    severity: "MEDIUM",
    title: "Northern CA Defensible Space — Pre-Season Push",
    description: "Cal Fire compliance season driving massive demand for vegetation clearance, defensible space work, and fire-resistant roofing upgrades across El Dorado, Placer, and Nevada counties.",
    zips: ["95762", "95672", "95614", "95636", "95945"],
    region: "Sacramento",
    trades: ["Landscaping", "Roofing"],
    urgency: "Seasonal",
    date: "2025-03",
    icon: "🌲",
    color: "#e86a2a",
    leads_potential: "120+",
    score_boost: 15,
  },
];

// Base zip data: density score + market tier
const ZIP_BASE_DATA = [
  { zip: "90272", city: "Pacific Palisades, LA",  base: 55, market: "premium",  trades: ["Roofing","General/Framing","Electrical"] },
  { zip: "91001", city: "Altadena, CA",           base: 52, market: "premium",  trades: ["General/Framing","Roofing","Electrical"] },
  { zip: "91103", city: "Pasadena, CA",           base: 58, market: "premium",  trades: ["Roofing","General/Framing","Electrical"] },
  { zip: "95814", city: "Sacramento Downtown",    base: 62, market: "mid",      trades: ["General/Framing","Plumbing/Mechanical"] },
  { zip: "94103", city: "San Francisco SOMA",     base: 65, market: "premium",  trades: ["Electrical","General/Framing"] },
  { zip: "94901", city: "San Rafael, Marin",      base: 60, market: "premium",  trades: ["Roofing","Landscaping"] },
  { zip: "95610", city: "Citrus Heights, CA",     base: 58, market: "mid",      trades: ["General/Framing","Landscaping"] },
  { zip: "93701", city: "Fresno Central",         base: 55, market: "value",    trades: ["Landscaping","Plumbing/Mechanical"] },
  { zip: "94501", city: "Alameda, CA",            base: 60, market: "mid",      trades: ["Roofing","General/Framing"] },
  { zip: "95762", city: "El Dorado Hills, CA",    base: 52, market: "mid",      trades: ["Landscaping","Roofing"] },
  { zip: "94110", city: "San Francisco Mission",  base: 63, market: "premium",  trades: ["General/Framing","Electrical"] },
  { zip: "95820", city: "Sacramento South",       base: 59, market: "mid",      trades: ["Roofing","General/Framing"] },
  { zip: "94538", city: "Fremont, CA",            base: 60, market: "mid",      trades: ["Electrical","Plumbing/Mechanical"] },
  { zip: "92408", city: "San Bernardino, CA",     base: 53, market: "value",    trades: ["General/Framing","Electrical"] },
  { zip: "95672", city: "Rescue/Granite Bay, CA", base: 54, market: "mid",      trades: ["Landscaping","Roofing"] },
];

const MARKET_MULTIPLIER = { premium: 1.15, mid: 1.0, value: 0.9 };

function buildZipRecommendations() {
  // Build a map of disaster boosts
  const zipBoosts = {};
  const zipDisasterTags = {};
  const zipDisasterTrades = {};
  for (const d of DISASTER_INTEL) {
    for (const z of d.zips) {
      zipBoosts[z] = (zipBoosts[z] || 0) + d.score_boost;
      zipDisasterTags[z] = zipDisasterTags[z] || d.type;
      zipDisasterTrades[z] = [...new Set([...(zipDisasterTrades[z] || []), ...d.trades])];
    }
  }

  return ZIP_BASE_DATA.map(z => {
    const boost = zipBoosts[z.zip] || 0;
    const multiplier = MARKET_MULTIPLIER[z.market] || 1;
    const rawScore = (z.base + boost) * multiplier;
    const score = Math.min(99, Math.round(rawScore));
    const disasterTag = zipDisasterTags[z.zip] || null;
    const trades = zipDisasterTrades[z.zip]
      ? [...new Set([...z.trades, ...zipDisasterTrades[z.zip]])]
      : z.trades;

    let tag = "🌲 GROWING";
    let reason = "Active construction market with steady contractor demand";
    if (score >= 90) { tag = "🔥 CRITICAL"; reason = "Disaster rebuild zone — highest demand in CA right now"; }
    else if (score >= 80) { tag = "⚡ HIGH"; reason = "High-activity market with strong subcontract demand"; }
    else if (score >= 70) { tag = "🌊 ACTIVE"; reason = "Active recovery or growth zone with good lead volume"; }

    if (disasterTag === "Wildfire") reason = `Wildfire recovery (${disasterTag}) — massive rebuild demand`;
    else if (disasterTag === "Flooding") reason = `Flood damage recovery — plumbing, foundation, landscape demand`;
    else if (disasterTag === "Wind Storm") reason = `Wind storm damage — roofing and landscape repair demand`;
    else if (disasterTag === "Drought Rehab") reason = `Drought rehab — landscaping and irrigation restoration boom`;
    else if (disasterTag === "Earthquake") reason = `Seismic activity — structural inspection and repair demand`;
    else if (disasterTag === "Wildfire Prep") reason = `Cal Fire season — defensible space and roofing demand`;

    return { zip: z.zip, city: z.city, score, tag, reason, trades, disasterTag, market: z.market };
  }).sort((a, b) => b.score - a.score);
}

module.exports = { DISASTER_INTEL, buildZipRecommendations };
