// ---------------------------------------------------------------------------
// Mock pricing database.
//
// IMPORTANT: every `comps` array below represents RECENT *SOLD* prices
// (completed sales), NOT asking/listing prices. Listings lie; sales don't.
// This is the single most important trust decision in the whole app.
//
// In production this module is replaced by a real PricingProvider that hits
// TCGplayer / PriceCharting (Pokémon) and eBay sold comps / Card Ladder
// (sports). The shape returned by `getCard()` is the contract the UI relies on,
// so a real provider just has to match it.
// ---------------------------------------------------------------------------

const CARD_DB = [
  // ----------------------------- POKÉMON ---------------------------------
  {
    id: "pkm-charizard-ex-151",
    game: "pokemon",
    name: "Charizard ex",
    subtitle: "Scarlet & Violet 151 · #199/165 · Special Illustration Rare",
    emoji: "🔥",
    variants: [
      {
        grade: "Raw / Near Mint",
        windowDays: 30,
        comps: [352, 369, 341, 378, 360, 355, 372, 348, 365, 380, 358, 344],
      },
      {
        grade: "PSA 10",
        windowDays: 45,
        comps: [690, 725, 705, 680, 740, 712, 698, 730],
      },
    ],
  },
  {
    id: "pkm-pikachu-vmax-vivid",
    game: "pokemon",
    name: "Pikachu VMAX",
    subtitle: "Vivid Voltage · #188/185 · Rainbow Rare",
    emoji: "⚡",
    variants: [
      {
        grade: "Raw / Near Mint",
        windowDays: 30,
        comps: [118, 125, 132, 121, 128, 115, 130, 124, 119, 127],
      },
      {
        grade: "PSA 10",
        windowDays: 60,
        comps: [285, 310, 295, 320, 300],
      },
    ],
  },
  {
    id: "pkm-charizard-base-4",
    game: "pokemon",
    name: "Charizard",
    subtitle: "Base Set · #4/102 · Holo (Unlimited)",
    emoji: "🐉",
    variants: [
      {
        grade: "Raw / Lightly Played",
        windowDays: 45,
        comps: [240, 275, 310, 220, 290, 260, 330, 255],
      },
      {
        grade: "PSA 9",
        windowDays: 90,
        comps: [820, 910, 875, 950, 840],
      },
    ],
  },
  {
    id: "pkm-mewtwo-151",
    game: "pokemon",
    name: "Mewtwo ex",
    subtitle: "Scarlet & Violet 151 · #150/165 · Ultra Rare",
    emoji: "🟣",
    variants: [
      {
        grade: "Raw / Near Mint",
        windowDays: 30,
        comps: [22, 25, 19, 27, 24, 21, 26, 23, 20, 28, 24, 22, 25],
      },
    ],
  },

  // ----------------------------- SPORTS ----------------------------------
  {
    id: "spt-wembanyama-prizm-rc",
    game: "sports",
    name: "Victor Wembanyama",
    subtitle: "2023-24 Panini Prizm · #136 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "Raw",
        windowDays: 30,
        comps: [44, 52, 39, 48, 55, 41, 50, 46, 58, 43, 49, 47],
      },
      {
        grade: "PSA 10",
        windowDays: 30,
        comps: [205, 240, 225, 260, 215, 250, 230],
      },
    ],
  },
  {
    id: "spt-luka-prizm-rc",
    game: "sports",
    name: "Luka Dončić",
    subtitle: "2018-19 Panini Prizm · #280 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "Raw",
        windowDays: 45,
        comps: [78, 92, 85, 70, 88, 95, 82, 76, 90],
      },
      {
        grade: "PSA 10",
        windowDays: 60,
        comps: [520, 580, 545, 610, 560],
      },
    ],
  },
  {
    id: "spt-mahomes-prizm-rc",
    game: "sports",
    name: "Patrick Mahomes",
    subtitle: "2017 Panini Prizm · #269 · Rookie",
    emoji: "🏈",
    variants: [
      {
        grade: "Raw",
        windowDays: 45,
        comps: [115, 130, 145, 122, 138, 128, 150, 134, 120],
      },
      {
        grade: "PSA 10",
        windowDays: 90,
        comps: [1100, 1250, 1180, 1320, 1210],
      },
    ],
  },
  {
    id: "spt-trout-topps-update-rc",
    game: "sports",
    name: "Mike Trout",
    subtitle: "2011 Topps Update · #US175 · Rookie",
    emoji: "⚾",
    variants: [
      {
        grade: "Raw",
        windowDays: 60,
        comps: [60, 75, 68, 82, 55, 70, 78, 64],
      },
      {
        grade: "PSA 10",
        windowDays: 90,
        comps: [950, 1050, 1000, 1120, 980],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// MockProvider — demo sold-comp data (used for sports, and as the offline
// fallback / featured list for Pokémon). Same interface as the live provider.
// ---------------------------------------------------------------------------
const MockProvider = {
  search(query, game) {
    const q = (query || "").trim().toLowerCase();
    return CARD_DB.filter((c) => {
      if (game && game !== "all" && c.game !== game) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q)
      );
    }).map((c) => ({ ...c, source: "demo" }));
  },

  getCard(id) {
    const c = CARD_DB.find((x) => x.id === id);
    return c ? { ...c, source: "demo" } : null;
  },
};

window.MockProvider = MockProvider;
