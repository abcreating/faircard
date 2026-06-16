// ---------------------------------------------------------------------------
// Hardwood verdict engine.
//
// Punch in an asking price → GOOD DEAL / FAIR / OVERPAY in plain English,
// judged against a fair-value BAND built from recent sales. The band tightens
// on liquid cards and widens when sales are thin — and we say so (confidence).
//
//   asking below band  -> GOOD DEAL  (X% under market — buy)
//   asking inside band -> FAIR       (at market)
//   asking above band  -> OVERPAY    (X% over market — counter or pass)
//
// "market" = the anchor value: median of recent sold comps (demo data) or the
// TCGplayer market price (live Pokémon). The band is the middle 50% of sales
// (IQR) for comps, or market ±12% for aggregate live data.
// ---------------------------------------------------------------------------

function percentile(sortedAsc, p) {
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = (sortedAsc.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

function assessConfidence(n, market, bandWidth) {
  const spread = market > 0 ? bandWidth / market : 1;
  // Sales count drives confidence first — a thin market is low-confidence even
  // if the few sales happen to cluster. This is the deck's trust feature.
  if (n < 5)
    return { level: "Low", note: `Only ${n} recent sales — thin market, treat as a rough read.` };
  if (spread > 0.45)
    return { level: "Low", note: `${n} sales but widely scattered prices — low confidence.` };
  if (n >= 10 && spread <= 0.2)
    return { level: "High", note: `${n} recent sales, prices clustered tight.` };
  return { level: "Medium", note: `${n} recent sales, moderate spread.` };
}

function classify(asking, market, low, high) {
  if (asking == null || isNaN(asking)) return null;
  const deltaPct = Math.round(((asking - market) / market) * 100);
  let label, call;
  if (asking < low) {
    label = "good";
    call = `${Math.abs(deltaPct)}% under market — buy`;
  } else if (asking > high) {
    label = "overpay";
    call = `${Math.abs(deltaPct)}% over market — counter or pass`;
  } else {
    label = "fair";
    call = `inside the band — right at market`;
  }
  return { label, call, deltaPct };
}

// --- demo data: real sold-comp distribution ---
function fromComps(asking, variant) {
  const comps = [...variant.comps].sort((a, b) => a - b);
  const n = comps.length;
  const market = percentile(comps, 0.5);
  const low = percentile(comps, 0.25);
  const high = percentile(comps, 0.75);

  return {
    dataType: "comps",
    market,
    band: { low, high },
    asking,
    grade: variant.grade,
    windowDays: variant.windowDays,
    population: variant.population ?? null,
    lastSale: variant.lastSale ?? null,
    history: variant.history ?? null,
    stats: { n, low: comps[0], q1: low, median: market, q3: high, high: comps[n - 1] },
    confidence: assessConfidence(n, market, high - low),
    verdict: classify(asking, market, low, high),
  };
}

// --- live data: aggregate market price + tolerance band ---
function fromPoints(asking, variant) {
  const pp = variant.pricePoints;
  const market = pp.market;
  const tol = 0.12;
  const low = market * (1 - tol);
  const high = market * (1 + tol);

  return {
    dataType: "points",
    market,
    band: { low, high },
    asking,
    grade: variant.grade,
    currency: pp.currency,
    points: pp,
    source: variant.source,
    sourceUrl: variant.sourceUrl,
    updatedAt: variant.updatedAt,
    population: null,
    lastSale: null,
    history: null,
    confidence: {
      level: "Medium",
      note: "Live market price (aggregated recent sales) — a solid estimate, not individual comps.",
    },
    verdict: classify(asking, market, low, high),
  };
}

function evaluate(asking, variant) {
  return variant.pricePoints ? fromPoints(asking, variant) : fromComps(asking, variant);
}

window.VerdictEngine = { evaluate };
