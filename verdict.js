// ---------------------------------------------------------------------------
// Verdict engine.
//
// Given an asking price and a set of recent SOLD comps, decide whether the
// asking price is Undervalued / Fair / Overvalued — and, just as important,
// show the work so the user can trust (or distrust) the call.
//
// Approach: the "fair band" is the interquartile range (IQR) of recent sales —
// i.e. the middle 50% of what cards actually sold for. That's a defensible,
// human-explainable definition of "fair": most recent buyers paid in this band.
//   asking < Q1            -> Undervalued (a real deal)
//   Q1 <= asking <= Q3     -> Fair
//   asking > Q3            -> Overvalued
// ---------------------------------------------------------------------------

function percentile(sortedAsc, p) {
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = (sortedAsc.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

// Confidence reflects how much we'd actually trust this verdict:
//   - more sold comps  = more trustworthy
//   - tighter spread   = more trustworthy
function assessConfidence(n, median, iqr) {
  const spreadRatio = median > 0 ? iqr / median : 1; // relative spread
  let score = 0;
  if (n >= 10) score += 2;
  else if (n >= 5) score += 1;
  if (spreadRatio <= 0.15) score += 2;
  else if (spreadRatio <= 0.3) score += 1;

  if (score >= 3) return { level: "High", note: `${n} recent sales, prices clustered tightly` };
  if (score >= 1) return { level: "Medium", note: `${n} recent sales, moderate price spread` };
  return { level: "Low", note: `Only ${n} recent sales or wide price spread — treat as a rough guide` };
}

// Live providers give an aggregate market price, not an array of sales.
// We anchor on the market price (which IS sales-derived) and judge against a
// tolerance band — and we say so, capping confidence since we can't see N.
function evaluatePoints(asking, variant) {
  const pp = variant.pricePoints;
  const market = pp.market;
  const tol = 0.12; // ±12% "fair" band around market — typical card bid/ask spread
  const low = market * (1 - tol);
  const high = market * (1 + tol);

  let label, blurb;
  const pct = Math.round((Math.abs(asking - market) / market) * 100);
  if (asking < low) {
    label = "undervalued";
    blurb = `Asking is about ${pct}% below the current market price. Looks like a deal.`;
  } else if (asking > high) {
    label = "overvalued";
    blurb = `Asking is about ${pct}% above the current market price. You're likely overpaying.`;
  } else {
    label = "fair";
    blurb = `Asking is within ~12% of the current market price. This is right around market.`;
  }

  return {
    label,
    blurb,
    asking,
    grade: variant.grade,
    dataType: "points",
    points: { ...pp, fairLow: low, fairHigh: high },
    source: variant.source,
    sourceUrl: variant.sourceUrl,
    updatedAt: variant.updatedAt,
    confidence: {
      level: "Medium",
      note: "Based on the market price (aggregated recent sales) — not individual comps, so treat as a solid estimate rather than a precise read.",
    },
  };
}

function evaluate(asking, variant) {
  if (variant.pricePoints) return evaluatePoints(asking, variant);
  const comps = [...variant.comps].sort((a, b) => a - b);
  const n = comps.length;

  const q1 = percentile(comps, 0.25);
  const median = percentile(comps, 0.5);
  const q3 = percentile(comps, 0.75);
  const low = comps[0];
  const high = comps[n - 1];
  const iqr = q3 - q1;

  let label, blurb;
  if (asking < q1) {
    label = "undervalued";
    const pct = Math.round(((median - asking) / median) * 100);
    blurb = `Asking is below the middle-50% range of recent sales — roughly ${pct}% under the median. Looks like a deal.`;
  } else if (asking > q3) {
    label = "overvalued";
    const pct = Math.round(((asking - median) / median) * 100);
    blurb = `Asking is above the middle-50% range of recent sales — roughly ${pct}% over the median. You're likely overpaying.`;
  } else {
    label = "fair";
    blurb = `Asking sits inside the middle-50% range of recent sales. This is right around market.`;
  }

  const confidence = assessConfidence(n, median, iqr);

  return {
    label,
    blurb,
    asking,
    grade: variant.grade,
    dataType: "comps",
    windowDays: variant.windowDays,
    stats: { n, low, q1, median, q3, high },
    confidence,
  };
}

window.VerdictEngine = { evaluate };
