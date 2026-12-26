# five

It's five o'clock somewhere. Every wallet has a spot on Earth (SHA-256 of its address, land only). Every hour, $FIVE's creator fees go to the holders whose spot's local clock reads 17:xx.

- `index.html` · the page: live clocks in 72 cities, your hour, the 24 hours of the day, one hour step by step, the split, pot, ledger, rules
- `docs.html` · FIVE(7), the manual · `status.html` · every source checked live
- `api/five.js` · `/api/five?a=spot|zone|sol|coin|hours|config`
- `test/site.js` · `node test/site.js` (offline, mocked)

Environment (set in Vercel, all optional until launch):

- `FIVE_MINT` · the coin's mint, turns on price, holders and market cap
- `FIVE_KEEPER` · the keeper wallet
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` · the hour ledger (`five:hours`, `five:sum`)
- `OPEN_METEO_KEY` · commercial Open-Meteo key, if you have one

Contract address and X link go in `assets/js/config.js`.
