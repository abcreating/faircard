// ---------------------------------------------------------------------------
// Provider router. The UI only talks to this.
//
// Routing:
//   - Pokémon  -> live API (PokemonLiveProvider), demo fallback on failure
//   - Sports   -> demo data (no free, CORS-friendly sold-comp API exists;
//                 this is the piece that needs a paid backend in production)
//
// Both providers return the same shapes, so the UI/verdict code is agnostic.
// ---------------------------------------------------------------------------

const Providers = {
  lastLiveError: null,

  async search(query, game) {
    const q = (query || "").trim();
    const tasks = [];

    // Pokémon: live when there's a query, else demo "featured" for instant paint.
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
              return MockProvider.search(q, "pokemon"); // graceful fallback
            })
        );
      } else {
        tasks.push(Promise.resolve(MockProvider.search(q, "pokemon")));
      }
    }

    // Sports: always demo.
    if (game === "sports" || game === "all") {
      tasks.push(Promise.resolve(MockProvider.search(q, "sports")));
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
