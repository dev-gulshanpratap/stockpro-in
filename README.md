# StockProphet India web app

Private proprietary trading research platform developed by Gulshan Pratap.

Next.js 16, React 19, TypeScript, Tailwind, Lightweight Charts and Recharts 3. The app uses same-origin Next.js route handlers. The Python service is optional and has a different API contract. There is no external API base URL to set.

## Reproduce locally

Use Node 24 with npm. The package engine requires Node 22.14 or newer. From this directory run the following commands.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm start
```

For development use `npm run dev`. The build and dev scripts select webpack explicitly. Keep the lockfile and use `npm run build` on Vercel. The broker secret is `UPSTOX_ACCESS_TOKEN`. The example contains no credentials.

## How to read the data

- A quote comes from Upstox V3 when a mapped instrument, a valid server token and consistent prices are available. Upstox V3 historical and intraday candles are preferred for supported ranges. Yahoo Finance supplies fallback quotes and candles. News combines Upstox and Yahoo when available. Prices from different providers and timestamps can differ. An index may show an explicitly marked daily close when a quote is missing.
- The selected symbol is polled about three seconds after a completed request while open, every 15 seconds pre-market and every minute after hours. Hidden tabs pause the main feed. A Live label requires an open weekday session, an Upstox quote timestamp within 15 seconds and a last trade within 60 seconds. Yahoo charts can be cached for 30 seconds. Cached fallback quotes, stale timestamps, failed updates, closed sessions and paused updates cannot authorize a paper fill.
- Session status estimates regular weekday hours in IST. The holiday endpoint provides additional closures where available. Special hours may differ. Default alerts run in the open Terminal. Tab notifications and server push are independent opt-ins. Browser sound permissions may limit playback.
- The bundled directory is a small local search index. Yahoo search can return additional symbols. The heatmap covers a curated subset with available quotes. The optional command `node scripts/build-upstox-map.js` rebuilds the NSE mapping from the public [Upstox instruments list](https://upstox.com/developer/api-documentation/instruments/). Review changed keys and run tests before deploying.
- The web forecast compares a completed five-minute bar with up to 30 earlier windows using RSI, EMA spread, MACD histogram and recent return. It needs at least 15 comparisons. A second candidate includes the time of day, one-bar movement and price range. It is used after at least eight disjoint outcomes when absolute return error is more than 2% lower over the most recent 24 available outcomes. The selected median move is scaled by 0.25, 0.5 or 1 using the same past outcomes. The initial weight is 0.5. The entire 10th–90th band is shifted by the corresponding change in the median. Direction agreement at 85/100 is only a simulation filter. A stale or out-of-session projection is marked historical.
- Evaluation uses at most 60 disjoint historical target windows. Each fit only sees labels ending before its test anchor. At least 20 held-out windows are needed before MAE, RMSE and directional accuracy are shown. These metrics cover all tested adjusted directions. Separate paper-trade performance is based on closed positions.
- The simulated MACD backtest uses one year of daily bars, an initial ₹1,00,000, next-open entries and exits after a cross, and a final close for remaining shares. Costs apply on both sides. The drawdown uses daily marked equity. Sharpe uses daily returns, a zero risk-free rate and 252 periods. The buy-and-hold comparison uses first and last closes. Results can be affected by corporate actions and missing bars.
- News sentiment uses keyword matching on filtered headlines. The option-chain view needs successful Upstox expiry and chain requests. The app shows an unavailable state when the chain cannot be validated.

## API migration

External callers of the original release should update their parsers. The UI already uses the new responses.

| Route | Response or change |
| --- | --- |
| GET /api/health | Process status and version. Provider availability is checked on the relevant data route. |
| GET /api/stocks/TCS.NS/summary | Quote fields include feed_source, quoted_at and traded_at. Times are Unix milliseconds. |
| GET /api/stocks/TCS.NS/bundle?period=1y&interval=1d | Price history and indicators with an optional quote. The UI uses only=chart to avoid a second quote call. |
| POST /api/predictions/TCS.NS?horizon_minutes=15 | Read trajectory, horizon_minutes, as_of and history_only. Remove dependencies on the old prediction_30hr field. Metrics can be null. |
| GET /api/screeners | Read quotes, updated_at and ranked arrays. Coverage depends on the feed. |
| GET /api/options?index=NIFTY%2050 | Read chain or null. A supported expiry can be specified as YYYY-MM-DD. |
| POST /api/backtest/TCS.NS?cost_bps=10 | Costs range from 0 to 500 basis points per side. Read equity, trades, total_trades, max_drawdown_pct and sharpe_ratio. |

Tests use deterministic data. Recheck live instrument mapping, feed latency, option-chain permissions and real deployment settings using the existing production configuration before relying on the connected features.

## Release 3.1

Browser history compares forecasts with the same provider's completed target bar. It checks pending entries on return and each visible minute. Up to 1,500 entries can be stored and unresolved entries age out of automatic checks after 26 days. The forecast metric is direction of the adjusted estimate, including WAIT. Baseline MAE compares the unchanged reference price against the actual close. Range coverage is the observed fraction of held-out outcomes inside the adjusted 10th–90th percentile band.

Settings show the current feed, regular calendar, and token expiry warning when available. The token is read only in server code. GET /api/session has no token field. GET /api/watch batches quotes. GET /api/trends provides up to 20 daily closes per index for the miniature charts. GET /api/stream accepts a supported symbol. Enabling live ticks opens a shared upstream LTPC socket per warm runtime and forwards filtered values over SSE. Stream subscriptions renew after approximately 50 seconds. Several server instances can compete for the broker connection allowance. Scheduled snapshots remain the fallback. Monitor usage before scaling.

The PWA saves only the offline screen and icon. Market data requires a network. Browser exports contain private journal data. Optional sync and desktop alerts are described in the parent extras directory.

The simulator requires at least 20 disjoint validation windows, lower MAE than the unchanged price and directional accuracy above 50% before issuing a directional paper signal. Eligibility is a heuristic. Previous windows become training history only after their outcomes are known. Model performance varies by symbol, horizon and market regime. Compare subsequent results separately in the journal.

The automatic watchlist uses a separate per-user list with atomic per-symbol mutations. Local state stays independent. Background rules require an authenticated account, configured Push API, scheduler and an available upstream quote. See [setup](../extras/SETUP-HINDI.md). Never give the browser the server key. The launcher stages web assets only. The separate Python API is unchanged.

## Data integrations

- [Upstox instrument master](https://upstox.com/developer/api-documentation/instruments/)
- [Historical candles](https://upstox.com/developer/api-documentation/v3/get-historical-candle-data/) and [intraday candles](https://upstox.com/developer/api-documentation/v3/get-intra-day-candle-data/)
- [Market feed V3](https://upstox.com/developer/api-documentation/v3/get-market-data-feed/) and [feed limits](https://upstox.com/developer/api-documentation/rate-limiting/)
- [Market holidays](https://upstox.com/developer/api-documentation/get-market-holidays/), [option chain](https://upstox.com/developer/api-documentation/get-pc-option-chain/) and [news](https://upstox.com/developer/api-documentation/get-news/)
- [Lightweight Charts by TradingView](https://www.tradingview.com/lightweight-charts/) with the built-in attribution retained.
