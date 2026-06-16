// ---------------------------------------------------------------------------
// Hardwood app controller. The "one screen, the whole answer":
// find a card → big value + trend + context → punch in a price → verdict.
// ---------------------------------------------------------------------------

const $ = (sel) => document.querySelector(sel);

const state = {
  game: "all",
  card: null,
  variant: null,
  variantIndex: 0,
};

function showStep(id) {
  ["step-capture", "step-card"].forEach((s) =>
    $("#" + s).classList.toggle("hidden", s !== id)
  );
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function money(n, currency = "USD") {
  const sym = currency === "EUR" ? "€" : "$";
  return sym + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

// ---------------------------- PHOTO ----------------------------------------
$("#photo").addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const dz = $("#dropzone");
  dz.classList.add("has-photo");
  $("#dropzone-inner").innerHTML = "";
  const img = document.createElement("img");
  img.className = "preview-img";
  img.src = URL.createObjectURL(file);
  img.alt = "Your card";
  $("#dropzone-inner").appendChild(img);
});

// ---------------------------- SEARCH / MATCH --------------------------------
function badge(c) {
  if (c.source === "live") return `<span class="badge live">● LIVE</span>`;
  return `<span class="badge demo">DEMO</span>`;
}
function thumb(c) {
  return c.image
    ? `<span class="emoji img"><img src="${c.image}" alt="" loading="lazy"/></span>`
    : `<span class="emoji">${c.emoji}</span>`;
}

function renderList(list, loadingLive) {
  const ul = $("#results");
  ul.innerHTML = "";
  if (!list.length && !loadingLive) {
    const q = $("#search").value.trim();
    ul.innerHTML =
      state.game === "pokemon" && q.length < 2
        ? `<li class="empty">Type a name to search live Pokémon prices.</li>`
        : `<li class="empty">No matches.<br/>Try “Wembanyama”, “Jordan”, “LeBron”, or a Pokémon like “Charizard”.</li>`;
    return;
  }
  list.forEach((c) => {
    const li = document.createElement("li");
    li.className = "result";
    li.innerHTML = `
      ${thumb(c)}
      <span class="meta">
        <div class="r-name">${c.name} ${badge(c)}</div>
        <div class="r-sub">${c.subtitle}</div>
      </span>
      <span class="chev">›</span>`;
    li.addEventListener("click", () => selectCard(c.id));
    ul.appendChild(li);
  });
  if (loadingLive) {
    const s = document.createElement("li");
    s.className = "empty live-spin";
    s.textContent = "Searching live Pokémon prices…";
    ul.appendChild(s);
  }
}

let searchTimer = null;
function scheduleSearch() {
  clearTimeout(searchTimer);
  const q = $("#search").value.trim();
  if (q.length >= 2 && (state.game === "pokemon" || state.game === "all")) {
    // sports renders instantly; only the live half needs a spinner hint
  }
  searchTimer = setTimeout(runSearch, 260);
}

let searchSeq = 0;
async function runSearch() {
  const seq = ++searchSeq;
  const q = $("#search").value;
  const qlen = q.trim().length;

  // Render the instant (demo sports) half first; the live half streams in.
  const livePending =
    (state.game === "pokemon" || state.game === "all") && qlen >= 2;
  const instant =
    state.game === "sports" || state.game === "all"
      ? MockProvider.search(q, "sports")
      : [];
  renderList(instant, livePending);

  let list = instant;
  try {
    list = await Providers.search(q, state.game);
  } catch (e) {
    list = instant;
  }
  if (seq !== searchSeq) return;
  renderList(list);
  if (Providers.lastLiveError && qlen >= 2) {
    const note = document.createElement("li");
    note.className = "empty";
    note.style.paddingTop = "8px";
    note.textContent = "⚠︎ Live Pokémon prices are slow/unavailable right now — try again shortly.";
    $("#results").appendChild(note);
  }
}

$("#search").addEventListener("input", scheduleSearch);
document.querySelectorAll(".seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.game = btn.dataset.game;
    runSearch();
  });
});

// ---------------------------- CARD SCREEN ----------------------------------
async function selectCard(id) {
  $("#results").style.opacity = "0.5";
  const card = await Providers.getCard(id);
  $("#results").style.opacity = "";
  if (!card || !card.variants || !card.variants.length) {
    alert(
      Providers.lastLiveError
        ? "Couldn't load live prices for that card. Try another."
        : "No pricing available for that card yet."
    );
    return;
  }
  state.card = card;
  state.variantIndex = 0;
  state.variant = card.variants[0];

  const head = card.image
    ? `<span class="emoji img big"><img src="${card.image}" alt=""/></span>`
    : `<span class="emoji">${card.emoji}</span>`;
  const sport = card.sport ? `<span class="sport-tag">${card.sport}</span>` : "";
  $("#card-head").innerHTML = `
    ${head}
    <span class="ch-meta">
      <div class="ch-name">${card.name} ${badge(card)}</div>
      <div class="ch-sub">${sport}${card.subtitle}</div>
    </span>`;

  // grade pills
  const g = $("#grades");
  g.innerHTML = "";
  card.variants.forEach((v, i) => {
    const b = document.createElement("button");
    b.className = "grade-pill" + (i === 0 ? " active" : "");
    b.textContent = v.grade;
    b.addEventListener("click", () => {
      state.variantIndex = i;
      state.variant = card.variants[i];
      document.querySelectorAll(".grade-pill").forEach((p, j) =>
        p.classList.toggle("active", j === i)
      );
      refresh();
    });
    g.appendChild(b);
  });

  $("#asking").value = "";
  $("#comps-detail").classList.add("hidden");
  $("#comps-toggle").textContent = "See the sales behind this ▾";
  refresh();
  showStep("step-card");
}

$("#asking").addEventListener("input", refresh);

function refresh() {
  const asking = parseFloat($("#asking").value);
  const info = VerdictEngine.evaluate(isNaN(asking) ? undefined : asking, state.variant);
  renderValueBlock(info);
  renderVerdict(info);
  renderComps(info);
}

// ----- big value + trend + sparkline + context -----
function sparkline(history) {
  const svg = $("#spark");
  if (!history || history.length < 2) {
    svg.innerHTML = "";
    return;
  }
  const min = Math.min(...history);
  const max = Math.max(...history);
  const span = max - min || 1;
  const W = 240, H = 56, pad = 4;
  const pts = history.map((v, i) => {
    const x = (i / (history.length - 1)) * W;
    const y = H - pad - ((v - min) / span) * (H - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const up = history[history.length - 1] >= history[0];
  const stroke = up ? "var(--green)" : "var(--red)";
  svg.innerHTML = `
    <polyline points="${pts.join(" ")}" fill="none" stroke="${stroke}" stroke-width="2"
      stroke-linejoin="round" stroke-linecap="round" />`;
}

function renderValueBlock(info) {
  const cur = info.currency;
  $("#value-big").textContent = money(Math.round(info.market), cur);

  // trend
  const t = $("#trend");
  if (info.history && info.history.length >= 2) {
    const first = info.history[0];
    const last = info.history[info.history.length - 1];
    const pct = Math.round(((last - first) / first) * 100);
    const up = pct > 0, flat = pct === 0;
    t.className = "trend " + (flat ? "flat" : up ? "up" : "down");
    t.textContent = `${flat ? "▬" : up ? "▲" : "▼"} ${Math.abs(pct)}% recent`;
  } else {
    t.className = "trend live";
    t.textContent = info.dataType === "points" ? "live price" : "";
  }
  sparkline(info.history);

  // context line — pop · last sale, or source/updated for live
  const parts = [];
  if (info.dataType === "points") {
    if (info.source) parts.push(info.source);
    if (info.updatedAt) parts.push("updated " + info.updatedAt);
  } else {
    parts.push(info.population != null ? `Pop ${info.population.toLocaleString()}` : "Raw");
    if (info.lastSale)
      parts.push(`last sold ${money(info.lastSale.price, cur)} · ${info.lastSale.daysAgo}d ago`);
  }
  $("#context-line").textContent = parts.join("  ·  ");
}

// ----- verdict -----
const VMETA = {
  good: { label: "GOOD DEAL", emoji: "🤑" },
  fair: { label: "FAIR", emoji: "👍" },
  overpay: { label: "OVERPAY", emoji: "🚩" },
};

function renderVerdict(info) {
  const out = $("#verdict-out");
  $("#comps-toggle").hidden = false;
  if (!info.verdict) {
    out.innerHTML = "";
    return;
  }
  const v = info.verdict;
  const meta = VMETA[v.label];
  const cur = info.currency;
  out.innerHTML = `
    <div class="verdict-card ${v.label}">
      <div class="v-top">
        <span class="v-badge">${meta.label}</span>
        <span class="v-emoji">${meta.emoji}</span>
      </div>
      <div class="v-call">${v.call}</div>
      <div class="v-band">Fair-value band: <b>${money(Math.round(info.band.low), cur)} – ${money(Math.round(info.band.high), cur)}</b></div>
      <div class="conf ${info.confidence.level}">
        <span class="cdot"></span>${info.confidence.level} confidence
      </div>
      <div class="conf-note">${info.confidence.note}</div>
    </div>`;
}

// ----- expandable comps -----
function rangeBar(info) {
  const cur = info.currency;
  let lo, hi, bandLo, bandHi, marker;
  if (info.dataType === "comps") {
    lo = info.stats.low; hi = info.stats.high;
    bandLo = info.band.low; bandHi = info.band.high; marker = info.market;
  } else {
    lo = Math.min(info.band.low, info.asking || info.band.low) * 0.95;
    hi = Math.max(info.band.high, info.asking || info.band.high) * 1.05;
    bandLo = info.band.low; bandHi = info.band.high; marker = info.market;
  }
  const span = hi - lo || 1;
  const pos = (x) => Math.max(0, Math.min(100, ((x - lo) / span) * 100));
  const asking = info.verdict ? info.asking : null;
  return `
    <div class="bar-wrap">
      <div class="bar-labels"><span>${money(Math.round(lo), cur)}</span><span>${money(Math.round(hi), cur)}</span></div>
      <div class="bar">
        <div class="bar-iqr" style="left:${pos(bandLo)}%; right:${100 - pos(bandHi)}%"></div>
        <div class="bar-median" style="left:${pos(marker)}%"></div>
        ${asking != null ? `<div class="bar-asking" style="left:${pos(asking)}%"></div>` : ""}
      </div>
      <div class="bar-legend">
        <span><i class="dot iqr"></i> fair band</span>
        <span><i class="dot med"></i> market</span>
        ${asking != null ? `<span><i class="dot ask"></i> this price</span>` : ""}
      </div>
    </div>`;
}

function renderComps(info) {
  const cur = info.currency;
  let rows;
  if (info.dataType === "comps") {
    const s = info.stats;
    rows = `
      <div class="row"><span class="k">Market (median sale)</span><span class="val big">${money(Math.round(info.market))}</span></div>
      <div class="row"><span class="k">Fair band (middle 50%)</span><span class="val">${money(Math.round(s.q1))} – ${money(Math.round(s.q3))}</span></div>
      <div class="row"><span class="k">Full sold range</span><span class="val">${money(s.low)} – ${money(s.high)}</span></div>
      <div class="row"><span class="k">Based on</span><span class="val">${s.n} sales · ${info.grade} · last ${info.windowDays} days</span></div>`;
  } else {
    const p = info.points;
    const link = info.sourceUrl
      ? `<div class="src-row"><a class="src-link" href="${info.sourceUrl}" target="_blank" rel="noopener">view live listings ↗</a></div>`
      : "";
    rows = `
      <div class="row"><span class="k">Market price</span><span class="val big">${money(p.market, cur)}</span></div>
      <div class="row"><span class="k">Fair band (±12%)</span><span class="val">${money(Math.round(info.band.low), cur)} – ${money(Math.round(info.band.high), cur)}</span></div>
      ${p.directLow != null ? `<div class="row"><span class="k">Lowest listing</span><span class="val">${money(p.directLow, cur)}</span></div>` : ""}
      <div class="row"><span class="k">Source</span><span class="val">${info.source}</span></div>${link}`;
  }
  $("#comps-detail").innerHTML = `<div class="receipt">${rows}${rangeBar(info)}</div>`;
}

$("#comps-toggle").addEventListener("click", () => {
  const d = $("#comps-detail");
  const open = d.classList.toggle("hidden") === false;
  $("#comps-toggle").textContent = open
    ? "Hide the sales ▴"
    : "See the sales behind this ▾";
});

// ---------------------------- BACK / INIT ----------------------------------
$("#back-to-capture").addEventListener("click", () => showStep("step-capture"));
runSearch();
