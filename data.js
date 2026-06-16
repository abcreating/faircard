// ---------------------------------------------------------------------------
// Hardwood — demo sold-comp database (basketball-led).
//
// Every `comps` array = recent *SOLD* prices (completed sales), never asks.
// `history` = the card's value over recent periods (oldest → newest) — powers
// the trend arrow + sparkline. `lastSale` and `population` give the one-line
// credibility context from the deck ("Pop 12,450 · last sold $245, 2d ago").
//
// In production this is replaced by a licensed sold-comp feed (eBay/CardLadder/
// Market Movers). The shape here is the contract the UI + verdict engine use.
// ---------------------------------------------------------------------------

const CARD_DB = [
  // ----------------------------- BASKETBALL (hero) -----------------------
  {
    id: "spt-wembanyama-prizm-rc",
    game: "sports",
    sport: "NBA",
    name: "Victor Wembanyama",
    subtitle: "2023-24 Panini Prizm · #136 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "PSA 10",
        population: 9120,
        windowDays: 30,
        lastSale: { price: 245, daysAgo: 2 },
        history: [180, 195, 188, 205, 212, 208, 225, 230, 240, 245],
        comps: [205, 240, 225, 260, 215, 250, 230, 238, 244, 232, 255, 228],
      },
      {
        grade: "Raw",
        population: null,
        windowDays: 30,
        lastSale: { price: 49, daysAgo: 1 },
        history: [38, 42, 40, 45, 44, 47, 46, 48, 50, 49],
        comps: [44, 52, 39, 48, 55, 41, 50, 46, 58, 43, 49, 47],
      },
    ],
  },
  {
    id: "spt-wembanyama-gold-prizm",
    game: "sports",
    sport: "NBA",
    name: "Victor Wembanyama",
    subtitle: "2023-24 Prizm Gold /10 · #136 · Rookie",
    emoji: "🏀",
    // Deliberately thin data — shows the wide band / LOW confidence story.
    variants: [
      {
        grade: "PSA 10",
        population: 4,
        windowDays: 90,
        lastSale: { price: 21000, daysAgo: 23 },
        history: [16000, 24000, 19000, 21000],
        comps: [16000, 24000, 19000, 21000],
      },
    ],
  },
  {
    id: "spt-luka-prizm-rc",
    game: "sports",
    sport: "NBA",
    name: "Luka Dončić",
    subtitle: "2018-19 Panini Prizm · #280 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "PSA 10",
        population: 18400,
        windowDays: 30,
        lastSale: { price: 560, daysAgo: 3 },
        history: [640, 610, 600, 585, 575, 560, 565, 558, 562, 560],
        comps: [520, 580, 545, 610, 560, 535, 575, 590, 548, 566],
      },
      {
        grade: "Raw",
        population: null,
        windowDays: 45,
        lastSale: { price: 84, daysAgo: 2 },
        history: [95, 92, 90, 88, 86, 85, 84, 83, 85, 84],
        comps: [78, 92, 85, 70, 88, 95, 82, 76, 90, 84],
      },
    ],
  },
  {
    id: "spt-jordan-fleer-rc",
    game: "sports",
    sport: "NBA",
    name: "Michael Jordan",
    subtitle: "1986 Fleer · #57 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "PSA 9",
        population: 5600,
        windowDays: 30,
        lastSale: { price: 16500, daysAgo: 5 },
        history: [14000, 14500, 15200, 15000, 15800, 16100, 16000, 16400, 16500, 16500],
        comps: [15000, 16500, 17200, 15800, 16900, 16100, 17500, 16300],
      },
      {
        grade: "PSA 8",
        population: 9800,
        windowDays: 45,
        lastSale: { price: 4800, daysAgo: 4 },
        history: [4200, 4400, 4300, 4600, 4500, 4700, 4650, 4800, 4750, 4800],
        comps: [4200, 4800, 5100, 4500, 4950, 4600, 5200, 4700],
      },
    ],
  },
  {
    id: "spt-lebron-chrome-rc",
    game: "sports",
    sport: "NBA",
    name: "LeBron James",
    subtitle: "2003-04 Topps Chrome · #111 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "PSA 10",
        population: 7200,
        windowDays: 30,
        lastSale: { price: 5400, daysAgo: 6 },
        history: [4800, 5000, 5100, 5300, 5200, 5450, 5350, 5500, 5420, 5400],
        comps: [4800, 5400, 5900, 5100, 5650, 5200, 6000, 5300],
      },
      {
        grade: "Raw",
        population: null,
        windowDays: 45,
        lastSale: { price: 220, daysAgo: 3 },
        history: [190, 200, 205, 215, 210, 225, 218, 222, 219, 220],
        comps: [180, 220, 260, 195, 240, 205, 270, 215],
      },
    ],
  },
  {
    id: "spt-edwards-prizm-rc",
    game: "sports",
    sport: "NBA",
    name: "Anthony Edwards",
    subtitle: "2020-21 Panini Prizm · #258 · Rookie",
    emoji: "🏀",
    variants: [
      {
        grade: "PSA 10",
        population: 11200,
        windowDays: 30,
        lastSale: { price: 138, daysAgo: 1 },
        history: [95, 105, 110, 118, 125, 130, 128, 134, 136, 138],
        comps: [110, 138, 155, 122, 145, 128, 160, 134, 142, 130],
      },
      {
        grade: "Raw",
        population: null,
        windowDays: 30,
        lastSale: { price: 27, daysAgo: 1 },
        history: [18, 20, 21, 23, 24, 25, 26, 26, 27, 27],
        comps: [22, 25, 19, 27, 24, 21, 26, 23, 20, 28, 24, 25],
      },
    ],
  },

  // ----------------------------- OTHER SPORTS ----------------------------
  {
    id: "spt-mahomes-prizm-rc",
    game: "sports",
    sport: "NFL",
    name: "Patrick Mahomes",
    subtitle: "2017 Panini Prizm · #269 · Rookie",
    emoji: "🏈",
    variants: [
      {
        grade: "PSA 10",
        population: 6400,
        windowDays: 45,
        lastSale: { price: 1210, daysAgo: 4 },
        history: [1100, 1150, 1180, 1160, 1220, 1200, 1240, 1230, 1215, 1210],
        comps: [1100, 1250, 1180, 1320, 1210, 1150, 1280, 1190],
      },
      {
        grade: "Raw",
        population: null,
        windowDays: 45,
        lastSale: { price: 132, daysAgo: 2 },
        history: [120, 124, 128, 130, 134, 132, 138, 135, 133, 132],
        comps: [115, 130, 145, 122, 138, 128, 150, 134, 120],
      },
    ],
  },
  {
    id: "spt-trout-topps-update-rc",
    game: "sports",
    sport: "MLB",
    name: "Mike Trout",
    subtitle: "2011 Topps Update · #US175 · Rookie",
    emoji: "⚾",
    variants: [
      {
        grade: "PSA 10",
        population: 8900,
        windowDays: 60,
        lastSale: { price: 985, daysAgo: 8 },
        history: [1050, 1030, 1010, 1000, 980, 990, 985, 982, 988, 985],
        comps: [950, 1050, 1000, 1120, 980, 920, 1040, 960],
      },
      {
        grade: "Raw",
        population: null,
        windowDays: 60,
        lastSale: { price: 70, daysAgo: 5 },
        history: [82, 80, 78, 75, 72, 70, 71, 69, 70, 70],
        comps: [60, 75, 68, 82, 55, 70, 78, 64],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// MockProvider — demo data for sports + offline fallback / featured Pokémon.
// Same interface as the live provider.
// ---------------------------------------------------------------------------
const MockProvider = {
  search(query, game) {
    const q = (query || "").trim().toLowerCase();
    return CARD_DB.filter((c) => {
      if (game && game !== "all" && c.game !== game) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        (c.sport && c.sport.toLowerCase().includes(q))
      );
    }).map((c) => ({ ...c, source: "demo" }));
  },

  getCard(id) {
    const c = CARD_DB.find((x) => x.id === id);
    return c ? { ...c, source: "demo" } : null;
  },
};

window.MockProvider = MockProvider;
