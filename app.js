// ---------------------------------------------------------------------------
// App controller: capture → match → price → verdict.
// Talks only to window.Providers (live Pokémon + demo sports).
// ---------------------------------------------------------------------------

const $ = (sel) => document.querySelector(sel);

const state = {
  game: "all",
  selectedCard: null,
  variant: null,
  searchSeq: 0, // guards against out-of-order async search responses
};

function showStep(id) {
  ["step-capture", "step-price", "step-verdict"].forEach((s) =>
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
  const url = URL.createObjectURL(file);
  const dz = $("#dropzone");
  dz.classList.add("has-photo");
  $("#dropzone-inner").innerHTML = "";
  const img = document.createElement("img");
  img.className = "preview-img";
  img.src = url;
  img.alt = "Your card";
  $("#dropzone-inner").appendChild(img);
});

// ---------------------------- SEARCH / MATCH --------------------------------
function sourceBadge(src) {
  if (src === "live") return `<span class="badge live">● LIVE</span>`;
  return `<span class="badge demo">DEMO</span>`;
}

function resultThumb(c) {
  if (c.image) return `<span class="emoji img"><img src="${c.image}" alt="" loading="lazy"/></span>`;
  return `<span class="emoji">${c.emoji}</span>`;
}

function renderList(list) {
  const ul = $("#results");
  ul.innerHTML = "";
  if (!list.length) {
    ul.innerHTML = `<li class="empty">No matching cards.<br/>Try “Charizard”, “Pikachu”, “Wembanyama”, or “Luka”.</li>`;
    return;
  }
  list.forEach((c) => {
    const li = document.createElement("li");
    li.className = "result";
    li.innerHTML = `
      ${resultThumb(c)}
      <span class="meta">
        <div class="r-name">${c.name} ${sourceBadge(c.source)}</div>
        <div class="r-sub">${c.subtitle}</div>
      </span>
      <span class="chev">›</span>`;
    li.addEventListener("click", () => selectCard(c.id));
    ul.appendChild(li);
  });
}

let searchTimer = null;
function scheduleSearch() {
  clearTimeout(searchTimer);
  const q = $("#search").value.trim();
  if (q.length >= 2) $("#results").innerHTML = `<li class="empty">Searching live prices…</li>`;
  searchTimer = setTimeout(runSearch, 280);
}

async function runSearch() {
  const seq = ++state.searchSeq;
  const q = $("#search").value;
  let list = [];
  try {
    list = await Providers.search(q, state.game);
  } catch (e) {
    list = [];
  }
  if (seq !== state.searchSeq) return; // a newer search superseded this one
  renderList(list);
  // surface a quiet note if live data fell back to demo
  if (Providers.lastLiveError && q.trim().length >= 2) {
    const note = document.createElement("li");
    note.className = "empty";
    note.style.paddingTop = "8px";
    note.textContent = "⚠︎ Live Pokémon prices unavailable right now — showing demo data.";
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

// ---------------------------- PRICE STEP -----------------------------------
async function selectCard(id) {
  $("#results").style.opacity = "0.5";
  const card = await Providers.getCard(id);
  $("#results").style.opacity = "";

  if (!card || !card.variants || !card.variants.length) {
    alert(
      Providers.lastLiveError
        ? "Couldn't load live prices for that card. Try another or check your connection."
        : "No pricing available for that card yet."
    );
    return;
  }
  state.selectedCard = card;

  const head = card.image
    ? `<span class="emoji img big"><img src="${card.image}" alt=""/></span>`
    : `<span class="emoji">${card.emoji}</span>`;
  $("#card-head").innerHTML = `
    ${head}
    <span>
      <div class="ch-name">${card.name} ${sourceBadge(card.source)}</div>
      <div class="ch-sub">${card.subtitle}</div>
    </span>`;

  const grade = $("#grade");
  grade.innerHTML = "";
  card.variants.forEach((v, i) => {
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = v.grade;
    grade.appendChild(opt);
  });
  state.variant = card.variants[0];
  grade.onchange = () => {
    state.variant = card.variants[Number(grade.value)];
  };

  $("#asking").value = "";
  showStep("step-price");
}

$("#evaluate").addEventListener("click", () => {
  const asking = parseFloat($("#asking").value);
  if (!asking || asking <= 0) {
    $("#asking").focus();
    $("#asking").parentElement.style.borderColor = "var(--red)";
    return;
  }
  $("#asking").parentElement.style.borderColor = "";
  const result = VerdictEngine.evaluate(asking, state.variant);
  renderVerdict(result);
  showStep("step-verdict");
});

// ---------------------------- VERDICT --------------------------------------
const VERDICT_META = {
  undervalued: { emoji: "🤑", headline: "Undervalued" },
  fair: { emoji: "👍", headline: "Fair value" },
  overvalued: { emoji: "🚩", headline: "Overvalued" },
};

function verdictHeader(r) {
  const meta = VERDICT_META[r.label];
  const cur = r.points && r.points.currency;
  return `
    <div class="verdict-card ${r.label}">
      <div class="v-badge">${meta.headline}</div>
      <div class="v-emoji">${meta.emoji}</div>
      <div class="v-headline">${money(r.asking, cur)}</div>
      <div class="v-blurb">${r.blurb}</div>
      <div class="conf ${r.confidence.level}">
        <span class="cdot"></span>${r.confidence.level} confidence
      </div>
      <div class="conf-note">${r.confidence.note}</div>
    </div>`;
}

function rangeBar({ bandLabel, markerLabel, lowV, highV, bandLo, bandHi, marker, asking, cur }) {
  const span = highV - lowV || 1;
  const pos = (v) => Math.max(0, Math.min(100, ((v - lowV) / span) * 100));
  return `
    <div class="bar-wrap">
      <div class="bar-labels"><span>${money(Math.round(lowV), cur)}</span><span>${money(Math.round(highV), cur)}</span></div>
      <div class="bar">
        <div class="bar-iqr" style="left:${pos(bandLo)}%; right:${100 - pos(bandHi)}%"></div>
        <div class="bar-median" style="left:${pos(marker)}%"></div>
        <div class="bar-asking" style="left:${pos(asking)}%"></div>
      </div>
      <div class="bar-legend">
        <span><i class="dot iqr"></i> ${bandLabel}</span>
        <span><i class="dot med"></i> ${markerLabel}</span>
        <span><i class="dot ask"></i> this price</span>
      </div>
    </div>`;
}

function renderCompsReceipt(r) {
  const s = r.stats;
  return `
    <div class="receipt">
      <h3>The sales behind this call</h3>
      <div class="row"><span class="k">Asking price</span><span class="val big">${money(r.asking)}</span></div>
      <div class="row"><span class="k">Median recent sale</span><span class="val big">${money(Math.round(s.median))}</span></div>
      <div class="row"><span class="k">Typical range (middle 50%)</span><span class="val">${money(Math.round(s.q1))} – ${money(Math.round(s.q3))}</span></div>
      <div class="row"><span class="k">Full sold range</span><span class="val">${money(s.low)} – ${money(s.high)}</span></div>
      <div class="row"><span class="k">Based on</span><span class="val">${s.n} sales · ${r.grade} · last ${r.windowDays} days</span></div>
      ${rangeBar({ bandLabel: "middle 50% of sales", markerLabel: "median", lowV: s.low, highV: s.high, bandLo: s.q1, bandHi: s.q3, marker: s.median, asking: r.asking, cur: null })}
    </div>`;
}

function renderPointsReceipt(r) {
  const p = r.points;
  const cur = p.currency;
  // Bar window centered on market so the fair band and asking are both visible.
  const lo = Math.min(p.fairLow, r.asking) * 0.95;
  const hi = Math.max(p.fairHigh, r.asking) * 1.05;
  const updated = r.updatedAt ? ` · updated ${r.updatedAt}` : "";
  const link = r.sourceUrl
    ? `<a class="src-link" href="${r.sourceUrl}" target="_blank" rel="noopener">view listings ↗</a>`
    : "";
  return `
    <div class="receipt">
      <h3>The market behind this call</h3>
      <div class="row"><span class="k">Asking price</span><span class="val big">${money(r.asking, cur)}</span></div>
      <div class="row"><span class="k">Market price</span><span class="val big">${money(p.market, cur)}</span></div>
      <div class="row"><span class="k">Fair band (±12%)</span><span class="val">${money(Math.round(p.fairLow), cur)} – ${money(Math.round(p.fairHigh), cur)}</span></div>
      ${
        p.directLow != null
          ? `<div class="row"><span class="k">Lowest listing</span><span class="val">${money(p.directLow, cur)}</span></div>`
          : ""
      }
      <div class="row"><span class="k">Source</span><span class="val">${r.source}${updated}</span></div>
      <div class="row"><span class="k">Variant</span><span class="val">${r.grade}</span></div>
      ${rangeBar({ bandLabel: "fair band (±12%)", markerLabel: "market", lowV: lo, highV: hi, bandLo: p.fairLow, bandHi: p.fairHigh, marker: p.market, asking: r.asking, cur })}
      ${link ? `<div class="src-row">${link}</div>` : ""}
    </div>`;
}

function renderVerdict(r) {
  const receipt = r.dataType === "points" ? renderPointsReceipt(r) : renderCompsReceipt(r);
  $("#verdict-out").innerHTML = verdictHeader(r) + receipt;
}

// ---------------------------- BACK / RESET ---------------------------------
$("#back-to-capture").addEventListener("click", () => showStep("step-capture"));
$("#back-to-price").addEventListener("click", () => showStep("step-price"));
$("#start-over").addEventListener("click", () => {
  $("#search").value = "";
  runSearch();
  showStep("step-capture");
});

// ---------------------------- INIT -----------------------------------------
runSearch();
