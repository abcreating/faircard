# FairCard — is that card a deal?

A simple, mobile-friendly app for card traders. Snap a card, enter the price it's
selling for, and get a verdict: **Undervalued / Fair / Overvalued** — always shown
with the pricing data behind the call.

## How it works
1. **Photo** of the card (for your reference) → **find the match**
2. Pick the **condition / grade**
3. Enter the **asking price**
4. Get a **verdict** with the median/market price, a fair-value band, and a
   confidence rating

## The trust principle
Verdicts use **recent sold / market prices — never asking prices.** Listings lie;
sales don't. The app always shows the data behind every call.

## Pricing data
- **Pokémon — live.** Real TCGplayer market prices via [pokemontcg.io](https://pokemontcg.io),
  including real card images.
- **Sports — demo data** for now. Production needs a paid sold-comps backend
  (eBay sold listings / Card Ladder / PriceCharting).

## Run locally
No build step. From this folder:
```
python3 -m http.server 4173
```
Then open http://localhost:4173

## Status
Early prototype. Not financial advice.
