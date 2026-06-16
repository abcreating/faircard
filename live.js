// ---------------------------------------------------------------------------
// Live Pokémon pricing provider — real data from pokemontcg.io.
//
// Trust note: the price we anchor verdicts to is TCGplayer's "market" price,
// which is computed from recent *sold* listings (not current asking prices).
// That keeps us consistent with the whole app's principle: sales, not asks.
//
// The API returns aggregate price points (low / mid / high / market) per finish
// — NOT an array of individual sales. So for live cards we render an honest
// "market price ± tolerance band" verdict rather than a sold-comp distribution,
// and we cap confidence accordingly. See verdict.js.
// ---------------------------------------------------------------------------

const PKM_API = "https://api.pokemontcg.io/v2/cards";

// pokemontcg.io can be slow/flaky. Never let it hang the UI — bail after 9s
// so the app falls back to its graceful "unavailable" state.
async function fetchJson(url, ms = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error("Pokémon API " + res.status);
    return await res.json();
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Pokémon API timed out");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Build a Lucene-ish name query: "char iz" -> name:char* name:iz*
function buildQuery(raw) {
  const tokens = (raw || "")
    .trim()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return null;
  return tokens.map((t) => `name:${t}*`).join(" ");
}

function humanizeFinish(key) {
  const map = {
    normal: "Normal",
    holofoil: "Holofoil",
    reverseHolofoil: "Reverse Holofoil",
    "1stEditionHolofoil": "1st Edition Holofoil",
    "1stEditionNormal": "1st Edition",
    unlimitedHolofoil: "Unlimited Holofoil",
  };
  return map[key] || key;
}

// Map one API card -> our search-result shape.
function toSearchResult(card) {
  const num = card.number ? `#${card.number}` : "";
  const parts = [card.set && card.set.name, num, card.rarity].filter(Boolean);
  return {
    id: "live:" + card.id,
    game: "pokemon",
    name: card.name,
    subtitle: parts.join(" · "),
    image: card.images && card.images.small,
    emoji: "🃏",
    source: "live",
  };
}

// Build verdict-ready variants from a card's tcgplayer/cardmarket prices.
function toVariants(card) {
  const variants = [];
  const tp = card.tcgplayer && card.tcgplayer.prices;
  if (tp) {
    for (const finish of Object.keys(tp)) {
      const p = tp[finish];
      if (!p) continue;
      const market = p.market || p.mid || p.directLow || null;
      if (!market) continue;
      variants.push({
        grade: humanizeFinish(finish) + " · Raw",
        source: "TCGplayer market price",
        sourceUrl: card.tcgplayer.url,
        updatedAt: card.tcgplayer.updatedAt,
        pricePoints: {
          market,
          low: p.low ?? null,
          high: p.high ?? null,
          directLow: p.directLow ?? null,
          currency: "USD",
        },
      });
    }
  }
  // Fallback to Cardmarket (EUR) if TCGplayer has nothing usable.
  if (!variants.length && card.cardmarket && card.cardmarket.prices) {
    const cm = card.cardmarket.prices;
    const market = cm.trendPrice || cm.averageSellPrice || cm.avg30 || null;
    if (market) {
      variants.push({
        grade: "Market (Cardmarket)",
        source: "Cardmarket trend price",
        sourceUrl: card.cardmarket.url,
        updatedAt: card.cardmarket.updatedAt,
        pricePoints: {
          market,
          low: cm.lowPrice ?? null,
          high: null,
          directLow: cm.lowPrice ?? null,
          currency: "EUR",
        },
      });
    }
  }
  return variants;
}

const PokemonLiveProvider = {
  async search(query) {
    const q = buildQuery(query);
    if (!q) return [];
    const url = `${PKM_API}?q=${encodeURIComponent(
      q
    )}&pageSize=30&orderBy=-set.releaseDate&select=id,name,number,rarity,set,images,tcgplayer,cardmarket`;
    const json = await fetchJson(url);
    // Only surface cards we can actually price — no dead ends for the user.
    return (json.data || [])
      .filter((c) => toVariants(c).length > 0)
      .slice(0, 15)
      .map(toSearchResult);
  },

  async getCard(liveId) {
    const apiId = liveId.replace(/^live:/, "");
    const card = (await fetchJson(`${PKM_API}/${encodeURIComponent(apiId)}`)).data;
    const variants = toVariants(card);
    return {
      id: liveId,
      game: "pokemon",
      name: card.name,
      subtitle: [card.set && card.set.name, card.number && `#${card.number}`, card.rarity]
        .filter(Boolean)
        .join(" · "),
      image: card.images && (card.images.large || card.images.small),
      emoji: "🃏",
      source: "live",
      variants,
    };
  },
};

window.PokemonLiveProvider = PokemonLiveProvider;
