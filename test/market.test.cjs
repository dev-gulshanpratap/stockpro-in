const ts = require('typescript');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
// Compile the application's actual TS modules inside this isolated test process.
require.extensions['.ts'] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
const { quoteNumbers, fromUpstox, feedState } = require('../lib/quote.ts');
const { performance, runBacktestStrategy } = require('../lib/backtest-engine.ts');
const { generatePrediction, horizons } = require('../lib/quant-predictor.ts');
const { calculateIndicators } = require('../lib/indicator-service.ts');
const { optionSummary } = require('../lib/options.ts');
const { rankings } = require('../lib/radar.ts');
const { relevantHeadline } = require('../lib/sentiment-engine.ts');
const { normalizeTicker, getStockSummary } = require('../lib/yahoo-service.ts');
const { sizeForPaper, enter, emptyPortfolio, closePosition, readPortfolio } = require('../lib/paper.ts');
const { marketBatch, getInstrumentKey } = require('../lib/upstox-service.ts');
const now = Date.parse('2026-12-17T10:00:05+05:30');
const row = {
  last_price: 2493.5,
  net_change: -68.6,
  prev_close_price: 2562.1,
  ohlc: { close: 2493.5 },
  timestamp: new Date(now).toISOString(),
  last_trade_time: String(now - 1000),
};
const q = fromUpstox(row, 'TCS.NS', 'TCS', 'open');
test('TCS previous session vs current candle', () => {
  assert.equal(q.previous_close, 2562.1);
  assert.equal(q.day_change_pct, -2.68);
  assert.equal(q.day_change, -68.6);
  assert.throws(() => quoteNumbers(200, 0));
});
test('reject conflicting close, no invented flat close on missing data', () => {
  assert.equal(fromUpstox({ ...row, prev_close_price: 2493.5 }), null);
  assert.equal(fromUpstox({ last_price: 100 }), null);
  assert.equal(fromUpstox({ ...row, prev_close_price: undefined }).previous_close, 2562.1);
});
test('freshness, pause, session, failed refresh and delayed source', () => {
  assert.equal(feedState(q, true, false, now), 'Live');
  assert.equal(feedState(q, false, false, now), 'Paused');
  assert.equal(feedState(q, true, true, now), 'Update failed');
  assert.equal(feedState({ ...q, market_status: 'closed' }, true, false, now), 'Closed');
  assert.equal(feedState({ ...q, traded_at: now - 65000 }, true, false, now), 'Delayed');
  assert.equal(feedState({ ...q, feed_source: 'Yahoo' }, true, false, now), 'Delayed');
  assert.equal(feedState(q, true, false, now + 16000), 'Delayed');
});
test('do not map a BSE symbol to the NSE book', () => {
  assert.equal(getInstrumentKey('TCS.BO'), null);
  assert.equal(normalizeTicker('ZOMATO.NS'), 'ETERNAL.NS');
  assert.equal(normalizeTicker('ZOMATO.BO'), 'ETERNAL.BO');
});
test('Upstox batch associates prices using instrument tokens even if order changes', async (t) => {
  const token = process.env.UPSTOX_ACCESS_TOKEN;
  process.env.UPSTOX_ACCESS_TOKEN = 'test-fixture';
  t.after(() => {
    if (token == null) delete process.env.UPSTOX_ACCESS_TOKEN;
    else process.env.UPSTOX_ACCESS_TOKEN = token;
  });
  const mock = t.mock.method(global, 'fetch', async (url) => {
    assert.ok(url.includes('/v3/market-quote/quotes'));
    return Response.json({
      status: 'success',
      data: {
        second: { ...row, instrument_token: getInstrumentKey('TCS.NS') },
        first: {
          ...row,
          instrument_token: getInstrumentKey('INFY.NS'),
          last_price: 105,
          net_change: 5,
          prev_close_price: 100,
        },
      },
    });
  });
  const data = await marketBatch(['INFY.NS', 'TCS.NS']);
  assert.equal(data.get('TCS.NS').current_price, 2493.5);
  assert.equal(data.get('INFY.NS').day_change_pct, 5);
  assert.equal(mock.mock.callCount(), 1);
});
test('Yahoo uses prior daily bar and actual open, not start-of-range close and day low', async (t) => {
  t.mock.method(global, 'fetch', async () =>
    Response.json({
      chart: {
        result: [
          {
            meta: {
              regularMarketPrice: 110,
              chartPreviousClose: 58,
              regularMarketDayLow: 95,
              regularMarketTime: now / 1000,
            },
            timestamp: [now / 1000 - 86400, now / 1000],
            indicators: { quote: [{ close: [100, 110], open: [99, 109] }] },
          },
        ],
      },
    }),
  );
  const s = await getStockSummary('TEST.NS');
  assert.equal(s.previous_close, 100);
  assert.equal(s.day_change_pct, 10);
  assert.equal(s.open_price, 109);
});
test('radar never substitutes gainers as 52 week highs', () => {
  const result = rankings([q, { ...q, symbol: 'X', day_change_pct: 1, week_52_high: 4000 }]);
  assert.equal(result.breakouts.length, 0);
  assert.equal(result.losers[0].price, q.current_price);
});
test('zero quantity when one share exceeds capital or planned risk', () => {
  assert.equal(sizeForPaper(1000, 100000, 2493, 2591.7, 2376.04, 'BEARISH').qty, 0);
  assert.equal(sizeForPaper(500, 1000, 400, 300, 510, 'BULLISH').qty, 0);
  assert.equal(sizeForPaper(10000, 400, 500, 496, 510, 'BULLISH').qty, 0);
});
test('direction and price validation on both sides', () => {
  for (const side of ['WAIT', 'NEUTRAL', 'BEARISH'])
    assert.equal(sizeForPaper(2000, 2000, 100, 95, 110, side).qty, 0);
  for (const px of [NaN, Infinity, 0, -1])
    assert.equal(sizeForPaper(2000, 2000, px, 95, 110, 'BULLISH').qty, 0);
  assert.deepEqual(
    sizeForPaper(10000, 5000, 100, 95, 110, 'BULLISH'),
    sizeForPaper(10000, 5000, 100, 105, 90, 'BEARISH'),
  );
});
test('budget invariants across 500 synthetic quotes', () => {
  for (let i = 1; i <= 500; i++) {
    const r = sizeForPaper(i * 39, i * 29, 100 + i, 99 + i, 104 + i, 'BULLISH');
    assert.ok(r.amount <= i * 29 && r.plannedRisk <= i * 29 * 0.02 + 1e-8);
  }
});
const signal = { direction: 'BULLISH', strength: 90, stop_loss: 2450, target_1: 2580, target_2: 2650 };
const scenario = {
  symbol: q.symbol,
  as_of: new Date(now - 5000).toISOString(),
  horizon_minutes: 5,
  signal,
  history_only: false,
};
test('paper ledger rejects WAIT, mismatched, stale, paused, empty cash and historical requests', () => {
  const book = emptyPortfolio();
  for (const patch of [
    { symbol: 'OTHER.NS' },
    { history_only: true },
    { signal: { ...signal, direction: 'NEUTRAL' } },
    { signal: { ...signal, strength: 70 } },
    { as_of: new Date(now - 360000).toISOString() },
  ])
    assert.throws(() => enter(book, q, 'Live', { ...scenario, ...patch }, 25000, now));
  assert.throws(() => enter(book, q, 'Paused', scenario, 25000, now));
  assert.throws(() => enter(book, q, 'Live', scenario, 1000, now));
  assert.throws(() => enter({ ...book, balance: 0 }, q, 'Live', scenario, 25000, now));
});
test('paper ledger rejects double opens, wrong symbol and double exits', () => {
  const a = enter(emptyPortfolio(), q, 'Live', scenario, 25000, now),
    t = a.trades[0];
  assert.equal(t.quantity, 10);
  assert.equal(a.balance, 75065);
  assert.throws(() => enter(a, q, 'Live', scenario, 25000, now));
  assert.throws(() => closePosition(a, t.id, { ...q, symbol: 'INFY.NS' }, 'Live', now));
  const b = closePosition(a, t.id, { ...q, current_price: 2500 }, 'Live', now);
  assert.equal(b.balance, 100065);
  assert.equal(b.trades[0].pnl, 65);
  assert.throws(() => closePosition(b, t.id, q, 'Live', now));
});
test('short paper P&L is signed correctly', () => {
  const a = enter(
    emptyPortfolio(),
    q,
    'Live',
    {
      ...scenario,
      signal: { ...signal, direction: 'BEARISH', stop_loss: 2520, target_1: 2400, target_2: 2350 },
    },
    25000,
    now,
  );
  const b = closePosition(a, a.trades[0].id, { ...q, current_price: 2490 }, 'Live', now);
  assert.equal(b.balance, 100035);
});
test('legacy local balances migrate without overwriting existing trades', () => {
  Object.defineProperty(global, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => (k.endsWith('balance') ? '98765.50' : null) },
  });
  try {
    assert.equal(readPortfolio().balance, 98765.5);
  } finally {
    delete global.localStorage;
  }
});
test('drawdown and Sharpe from actual equity; zero variance has no Sharpe', () => {
  assert.equal(performance([100, 125, 100, 110]).max_drawdown_pct, 20);
  assert.equal(performance([100, 110, 110]).sharpe_ratio, 11.22);
  assert.equal(performance([100, 100, 100]).sharpe_ratio, null);
});
test('MACD uses next open, accepts zero, counts round trips and charges both sides', () => {
  const bars = Array.from({ length: 40 }, (_, i) => ({
    date: new Date(now + i * 86400000).toISOString(),
    open: i === 5 ? 125 : 100,
    close: 100,
  }));
  const ind = bars.map((b, i) => ({
    date: b.date,
    macd: i === 2 || i === 3 ? 1 : i === 4 ? -1 : 0,
    macd_signal: 0,
  }));
  const r = runBacktestStrategy('X', bars, ind);
  assert.equal(r.total_trades, 1);
  assert.equal(r.winning_trades, 1);
  assert.equal(r.trades[0].date, bars[3].date);
  assert.equal(r.trades[1].price, 125);
  assert.equal(r.strategy_return_pct, 25);
  assert.ok(runBacktestStrategy('X', bars, ind, 100000, 10).strategy_return_pct < 25);
  assert.throws(() => runBacktestStrategy('X', bars, ind, 0));
});
test('OI ratio and min payout use one expiry, no fabricated chain on missing data', () => {
  const rows = [100, 110, 120].map((strike, i) => ({
    underlying_key: 'N',
    expiry: '2026-12-22',
    strike_price: strike,
    underlying_spot_price: 110,
    call_options: { market_data: { oi: [10, 80, 10][i] } },
    put_options: { market_data: { oi: [20, 80, 20][i] } },
  }));
  const r = optionSummary('Nifty', 'N', '2026-12-22', rows);
  assert.equal(r.pcr, 1.2);
  assert.equal(r.maxPain, 110);
  assert.equal(optionSummary('Nifty', 'N', '2026-12-29', rows), null);
  assert.equal(optionSummary('Nifty', 'N', '2026-12-22', null), null);
});
test('news excludes unrelated companies', () => {
  assert.equal(relevantHeadline('RELIANCE.NS', 'Reliance (RS) update', ['RS']), false);
  assert.equal(relevantHeadline('RELIANCE.NS', 'DuPont launches product', []), false);
  assert.equal(relevantHeadline('RELIANCE.NS', 'Reliance Industries reports results', []), true);
});
const history = [];
for (let d = 0; d < 21; d++)
  for (let i = 0; i < (d === 20 ? 45 : 75); i++) {
    const time = Date.UTC(2026, 9, 1 + d, 3, 45) + i * 300000;
    const close = 100 + Math.sin(i * 0.12 + d) * 3 + i * 0.01;
    history.push({
      date: new Date(time).toISOString(),
      close,
      open: close - 0.1,
      high: close + 0.5,
      low: close - 0.5,
      volume: 1000,
    });
  }
const indicators = calculateIndicators('X', '1mo', '5m', history).data;
const at = Date.parse(history.at(-1).date) + 300001;
for (const minutes of horizons)
  test('forecast ends at exactly ' + minutes + ' minutes', () => {
    const f = generatePrediction('X', history, indicators, minutes, at);
    assert.equal(Date.parse(f.trajectory.at(-1).timestamp) - Date.parse(f.as_of), minutes * 60000);
    assert.equal(f.trajectory[0].predicted_price, Math.round(f.current_price * 100) / 100);
    assert.ok(f.metrics.samples >= 20);
    assert.ok(f.metrics.directional_accuracy >= 0 && f.metrics.directional_accuracy <= 100);
    assert.ok(
      f.trajectory.every((p) => p.lower_bound <= p.predicted_price && p.predicted_price <= p.upper_bound),
    );
  });
test('ignores unfinished candles, rejects invalid horizons and blocks stale signals', () => {
  const copy = history.map((x) => ({ ...x }));
  copy.at(-1).close = 10000;
  const f = generatePrediction('X', copy, indicators, 15, at - 2);
  assert.equal(f.current_price, history.at(-2).close);
  assert.throws(() => generatePrediction('X', copy, indicators, 42, at));
  const stale = generatePrediction('X', history, indicators, 15, at + 3600000);
  assert.ok(stale.history_only);
  assert.equal(stale.signal.direction, 'NEUTRAL');
  assert.equal(stale.signal.stop_loss, undefined);
});

test('search offers distinct Tata Motors symbols and avoids an incorrect midpoint index key', async (t) => {
  const { searchStocks } = require('../lib/yahoo-service.ts');
  t.mock.method(global, 'fetch', async () => Response.json({ quotes: [] }));
  const rows = await searchStocks('tatamotors');
  assert.deepEqual(rows.map((s) => s.symbol).sort(), ['TMCV.NS', 'TMPV.NS']);
  assert.notEqual(getInstrumentKey('TMCV.NS'), getInstrumentKey('TMPV.NS'));
  assert.equal(getInstrumentKey('^NSEMDCP50'), null);
});
test('instrument refresh ignores other exchanges and ambiguous matches', () => {
  const { instruments } = require('../scripts/build-upstox-map.js');
  const x = { segment: 'NSE_EQ', instrument_key: 'NSE_EQ|IN123', trading_symbol: 'ABC' };
  const keys = instruments([
    x,
    { ...x, instrument_key: 'NSE_EQ|IN234' },
    { ...x, trading_symbol: 'TCS' },
    { ...x, segment: 'BSE_EQ', trading_symbol: 'BSEONLY' },
  ]);
  assert.equal(keys['ABC.NS'], undefined);
  assert.equal(keys['BSEONLY.NS'], undefined);
  assert.equal(keys['TCS.NS'], x.instrument_key);
});
test('history drops invalid candles and the standalone 15:30 IST quote', async (t) => {
  const { getStockHistory } = require('../lib/yahoo-service.ts');
  const end = Date.parse('2026-12-17T15:30:00+05:30') / 1000;
  t.mock.method(global, 'fetch', async () =>
    Response.json({
      chart: {
        result: [
          {
            timestamp: [end - 600, end - 300, end],
            indicators: {
              quote: [
                {
                  open: [null, 99, 100],
                  high: [108, 103, 100],
                  low: [91, 95, 100],
                  close: [100, 100, 100],
                },
              ],
            },
          },
        ],
      },
    }),
  );
  const history = await getStockHistory('MOCK.NS', '5d', '5m');
  assert.equal(history.bars.length, 1);
  assert.equal(history.bars[0].open, 99);
});

test('one directory entry per symbol and no empty sectors', () => {
  const { INDIAN_STOCKS, SECTORS } = require('../lib/stocks-db.ts');
  assert.equal(new Set(INDIAN_STOCKS.map((x) => x.symbol)).size, INDIAN_STOCKS.length);
  for (const sector of SECTORS) assert.ok(INDIAN_STOCKS.some((s) => s.sector === sector));
});

test('deny retired credentials, even with accidental padding, and allow a replacement', () => {
  const { usableCredential } = require('../lib/upstox-service.ts');
  const fingerprint = require('node:crypto').createHash('sha256').update('retired-fixture').digest('hex');
  assert.equal(usableCredential('  retired-fixture\n', fingerprint), null);
  assert.equal(usableCredential(undefined), null);
  assert.equal(usableCredential('  current-fixture ', fingerprint), 'current-fixture');
});
