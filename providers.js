// ---------------------------------------------------------------------------
// Provider router. The UI only talks to this.
//
// Routing:
//   - Sports  -> demo data (the hero category; production licenses a sold-comp
//                feed — eBay / CardLadder / Market Movers)
//   - Pokémon -> live API (pokemontcg.io) when there's a query; proof that the
//                engine runs on real data today
//
// Sports is listed first so basketball leads the results, per the deck.
// ---------------------------------------------------------------------------

const Providers = {
  lastLiveError: null,

  async search(query, game) {
    const q = (query || "").trim();
    const tasks = [];

    // Sports demo — instant, leads the list.
    if (game === "sports" || game === "all") {
      tasks.push(Promise.resolve(MockProvider.search(q, "sports")));
    }

    // Pokémon live — only with a real query (no free featured list).
    if (game === "pokemon" || game === "all") {
      if (q.length >= 2) {
        tasks.push(
          PokemonLiveProvider.search(q)
            .then((r) => {
              this.lastLiveError = null;
              return r;
            })
            .catch((e) => {
              this.lastLiveError = e.message || "live lookup failed";
              return [];
            })
        );
      }
    }

    const groups = await Promise.all(tasks);
    return groups.flat();
  },

  async getCard(id) {
    if (id.startsWith("live:")) {
      try {
        const card = await PokemonLiveProvider.getCard(id);
        this.lastLiveError = null;
        return card;
      } catch (e) {
        this.lastLiveError = e.message || "live lookup failed";
        return null;
      }
    }
    return MockProvider.getCard(id);
  },
};

window.Providers = Providers;
