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

test('search offers distinct Tata Motors symbols and uses the exact Midcap 50 key', async (t) => {
  const { searchStocks } = require('../lib/yahoo-service.ts');
  t.mock.method(global, 'fetch', async () => Response.json({ quotes: [] }));
  const rows = await searchStocks('tatamotors');
  assert.deepEqual(rows.map((s) => s.symbol).sort(), ['TMCV.NS', 'TMPV.NS']);
  assert.notEqual(getInstrumentKey('TMCV.NS'), getInstrumentKey('TMPV.NS'));
  assert.equal(getInstrumentKey('^NSEMDCP50'), 'NSE_INDEX|Nifty Midcap 50');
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

const { capture, settle, score, simulation } = require('../lib/journal.ts');
const { parseBars, getStockHistory: historyService } = require('../lib/history.ts');
const { schedule, parseDays, istDate } = require('../lib/sessions.ts');
const { candleStudy } = require('../lib/study.ts');
const { ticks } = require('../lib/ltpc.ts');
const { validate, restore } = require('../lib/backup.ts');
const { getStockSentiment } = require('../lib/sentiment-engine.ts');
test('exact BSE index keys stay separate from NSE Bank', () => {
  assert.equal(getInstrumentKey('BSE-BANK.BO'), 'BSE_INDEX|BANKEX');
  assert.equal(getInstrumentKey('^BSESN'), 'BSE_INDEX|SENSEX');
  assert.equal(getInstrumentKey('^NSEBANK'), 'NSE_INDEX|Nifty Bank');
});
test('IST date, weekend, pre-open, close and exchange-specific holidays', () => {
  const days = parseDays([
    {
      date: '2026-12-17',
      closed_exchanges: ['BSE'],
      holiday_type: 'TRADING_HOLIDAY',
      description: 'BSE holiday',
    },
    { date: '2026-12-17', closed_exchanges: ['NSE'], holiday_type: 'SETTLEMENT_HOLIDAY' },
  ]);
  assert.equal(schedule(now, 'BSE-BANK.BO', days).status, 'closed');
  assert.equal(schedule(now, '^NSEI', days).status, 'open');
  assert.equal(schedule(Date.parse('2026-12-17T09:10+05:30'), '').status, 'pre-market');
  assert.equal(schedule(Date.parse('2026-12-17T15:30+05:30'), '').status, 'closed');
  assert.equal(schedule(Date.parse('2026-12-20T10:00+05:30'), '').status, 'closed');
  assert.equal(istDate(Date.parse('2026-12-16T20:00Z')), '2026-12-17');
});
test('Upstox rejects malformed bars and removes duplicates, future candles, invalid session times', () => {
  const r = ['2026-12-17T09:15:00+05:30', 10, 11, 9, 10, 345];
  const out = parseBars(
    [
      r,
      [r[0], 10, 11, 9, 11, 340],
      ['2026-12-17T09:05:00+05:30', 10, 11, 9, 10],
      ['2026-12-17T09:20:00+05:30', 10, 11, 9, 13],
      ['2026-12-17T14:35:00+05:30', 10, 11, 9, 10],
    ],
    '5m',
    now,
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].close, 11);
});
const draft = {
  ...scenario,
  generated_at: new Date(now).toISOString(),
  current_price: 100,
  trajectory: [{ predicted_price: 103 }],
  source: 'Upstox',
};
const sample = capture(draft);
const matching = {
  symbol: q.symbol,
  source: 'Upstox',
  interval: '5m',
  bars: [{ date: new Date(sample.due - 300000).toISOString(), close: 104 }],
};
test('forecast uses exact completed same-provider candle only', () => {
  for (const patch of [
    { source: 'Yahoo' },
    { symbol: 'INFY.NS' },
    { interval: '1d' },
    { bars: [{ date: new Date(sample.due).toISOString(), close: 123 }] },
  ])
    assert.equal(settle([sample], { ...matching, ...patch }, sample.due + 600000)[0].actual, undefined);
  assert.equal(settle([sample], matching, sample.due - 1)[0].actual, undefined);
  const done = settle([sample], matching, sample.due + 1000)[0];
  assert.equal(done.actual, 104);
  assert.equal(
    settle([done], { ...matching, bars: [{ ...matching.bars[0], close: 111 }] }, sample.due + 1000)[0].actual,
    104,
  );
});
test('late scenarios, pending entries and historical scenarios never inflate measured results', () => {
  const old = capture({ ...draft, generated_at: new Date(sample.due + 100).toISOString() });
  assert.equal(old.historical, true);
  assert.equal(score([sample, { ...old, actual: 99 }]).accuracy, null);
  assert.deepEqual(score([{ ...sample, actual: 101 }, { ...sample, actual: 97 }, old, sample]), {
    n: 2,
    correct: 1,
    accuracy: 50,
    error: 4,
    baseline: 2,
  });
});
test('practice costs are charged on entry and exit, including shorts', () => {
  assert.equal(simulation(1, 100, 110, 10), 9.79);
  assert.equal(simulation(-1, 110, 100, 10), 9.79);
  assert.throws(() => simulation(1, 100, 110, -1));
});
test('range uses prior candles, excluding the current breakout', () => {
  const row = { open: 10, high: 11, close: 10, low: 9 };
  const info = candleStudy([row, row, { ...row, high: 13, close: 12 }]);
  assert.deepEqual(info, { support: 9, resistance: 11, pattern: 'Above prior range', count: 2 });
  assert.equal(candleStudy([row, row, row]).pattern, 'Doji');
});
test('option greeks, volume, OI change and zero values survive parsing', () => {
  const opt = {
    market_data: { ltp: 100, volume: 0, oi: 20, prev_oi: 30 },
    option_greeks: { delta: 0.6, iv: 19, gamma: 0, theta: -4.31, vega: 3 },
  };
  const out = optionSummary(
    'NIFTY 50',
    'k',
    'exp',
    [100, 200].map((strike_price) => ({
      strike_price,
      expiry: 'exp',
      underlying_key: 'k',
      underlying_spot_price: 112,
      call_options: opt,
      put_options: { market_data: { oi: 19 } },
    })),
  );
  assert.equal(out.rows[0].call.theta, -4.31);
  assert.equal(out.rows[0].call.change, -10);
  assert.equal(out.rows[0].call.gamma, 0);
  assert.equal(out.rows[0].call.volume, 0);
  assert.equal(out.rows[0].put.iv, null);
});
function mockToken(t) {
  const saved = process.env.UPSTOX_ACCESS_TOKEN;
  process.env.UPSTOX_ACCESS_TOKEN = 'test-data';
  t.after(() => {
    if (saved == null) delete process.env.UPSTOX_ACCESS_TOKEN;
    else process.env.UPSTOX_ACCESS_TOKEN = saved;
  });
}
test('news results deduplicate providers and omit unsafe links and stale items', async (t) => {
  mockToken(t);
  t.mock.method(global, 'fetch', async (url) => {
    if (url.includes('/v2/news'))
      return Response.json({
        status: 'success',
        data: {
          [getInstrumentKey('TCS.NS')]: [
            {
              heading: 'TCS revenue growth',
              article_link: 'https://example.com/a',
              published_time: Date.now(),
            },
          ],
        },
      });
    return Response.json({
      news: ['TCS revenue growth', 'TCS today', 'TCS old', 'TCS report'].map((title, i) => ({
        title,
        link: i === 1 ? 'javascript:void(0)' : 'https://example.org',
        providerPublishTime: Date.now() / 1000 - (i === 2 ? 30 * 86400 : 340),
      })),
    });
  });
  const r = await getStockSentiment('TCS.NS');
  assert.equal(r.articles.length, 2);
  assert.equal(r.feeds.length, 2);
});
test('stream decoder ignores malformed messages and stale ticks', () => {
  const vari = (n) => {
    const b = [];
    do {
      b.push((n % 128) + (n >= 128 ? 128 : 0));
      n = Math.floor(n / 128);
    } while (n);
    return b;
  };
  const bytes = (i, b) => [i * 8 + 2, ...vari(b.length), ...b];
  const d = Buffer.alloc(8);
  d.writeDoubleLE(487.25);
  const ltpc = [9, ...d, 16, ...vari(now - 300)];
  const map = [...bytes(1, Buffer.from('BSE_INDEX|BANKEX')), ...bytes(2, bytes(1, ltpc))];
  const payload = Buffer.from([8, 1, ...bytes(2, map), 24, ...vari(now)]);
  assert.deepEqual(ticks(payload, now), [
    { key: 'BSE_INDEX|BANKEX', last: 487.25, trade: now - 300, time: now },
  ]);
  assert.deepEqual(ticks(payload, now + 90000), []);
  assert.deepEqual(ticks(payload.subarray(0, 4), now), []);
});
test('invalid workspace is rejected before touching local storage', () => {
  const backup = {
    watch: ['RELIANCE.NS'],
    paper: emptyPortfolio(),
    alerts: [],
    history: [sample],
    version: 3,
  };
  assert.equal(validate(backup).version, 3);
  assert.throws(() => restore({ ...backup, watch: ['/invalid/path'] }), /Invalid backup/);
  assert.throws(() => restore({ ...backup, paper: { balance: Infinity, trades: [] } }), /Invalid backup/);
  assert.throws(() => restore({ ...backup, history: [{ ...sample, base: 0 }] }), /Invalid backup/);
});
test('Upstox historical route maps BANKEX and produces ordered bars', async (t) => {
  mockToken(t);
  const stamp = Date.now();
  t.mock.method(global, 'fetch', async (url) => {
    assert.match(url, /BSE_INDEX%7CBANKEX/);
    return Response.json({
      status: 'success',
      data: {
        candles: [0, 1, 2].map((i) => [
          new Date(stamp - i * 86400000 - 1000).toISOString(),
          12,
          14,
          10,
          13,
          1,
        ]),
      },
    });
  });
  const h = await historyService('BSE-BANK.BO', '1y', '1d');
  assert.equal(h.source, 'Upstox');
  assert.equal(h.bars.length, 3);
  assert.ok(h.bars[0].date < h.bars[1].date);
});
test('index fallback only compares completed regular daily bars', () => {
  const { lastIndexClose } = require('../lib/index-close.ts');
  const day = 86400000;
  const h = {
    symbol: 'BSE-BANK.BO',
    source: 'Upstox',
    interval: '1d',
    bars: [2, 1, 0].map((i) => ({
      date: new Date(now - i * day).toISOString(),
      open: 101,
      high: 110,
      low: 90,
      close: 104 - i,
      volume: 0,
    })),
  };
  const close = lastIndexClose(h, now);
  assert.equal(close.current_price, 103);
  assert.equal(close.previous_close, 102);
  assert.equal(feedState(close, true, false, now), 'Delayed');
  assert.equal(lastIndexClose(h, now + 9 * day), null);
  assert.equal(lastIndexClose({ ...h, symbol: 'TCS.NS' }, now), null);
});

const { pastWeight, passesValidation, preferContext } = require('../lib/quant-predictor.ts');
const { bySymbol } = require('../lib/journal.ts');
const { classifyHeadline } = require('../lib/sentiment-engine.ts');
const { eligible, trustedSubscription } = require('../lib/push-rules.ts');

test('IST dates preserve the midnight trading session across year boundaries', () => {
  assert.equal(istDate(Date.parse('2026-12-16T18:30:00.000Z')), '2026-12-17');
  assert.equal(istDate(Date.parse('2026-12-31T18:30:00Z')), '2027-01-01');
});
test('adaptive weight uses only recent known returns and has a cold start', () => {
  const good = { raw: 0.012, actual: 0.012 },
    noisy = { raw: 0.012, actual: 0.001 };
  assert.equal(pastWeight([good]), 0.5);
  assert.equal(pastWeight(Array(24).fill(good)), 1);
  assert.equal(pastWeight([...Array(200).fill(good), ...Array(24).fill(noisy)]), 0.25);
});
test('future bars have no effect on reported metrics or the current scenario', () => {
  const prefix = history.slice(0, -100);
  const time = Date.parse(prefix.at(-1).date) + 300001;
  const pred = generatePrediction('X', prefix, indicators.slice(0, prefix.length), 15, time);
  const altered = history.map((bar, i) => (i < prefix.length ? bar : { ...bar, close: bar.close * 500 }));
  assert.deepEqual(generatePrediction('X', altered, indicators, 15, time), pred);
  assert.ok(pred.metrics.raw_mae >= 0 && pred.metrics.baseline_mae >= 0);
});
test('flat markets cannot qualify as improvements over the unchanged baseline', () => {
  const noisy = history.map((b) => ({ ...b, open: 100, high: 100, low: 100, close: 100 }));
  const f = generatePrediction('X', noisy, calculateIndicators('X', '1mo', '5m', noisy).data, 15, at);
  assert.equal(f.metrics.validated, false);
  assert.equal(f.signal.direction, 'NEUTRAL');
  assert.equal(f.signal.stop_loss, undefined);
});
test('forward dashboard separates symbols and excludes pending and historical results', () => {
  const a = { symbol: 'A.NS', base: 100, target: 101, actual: 102, historical: false };
  const r = bySymbol([
    a,
    { ...a, actual: undefined },
    { ...a, historical: true },
    { ...a, symbol: 'B.NS', actual: 97 },
  ]);
  assert.equal(r[0].n, 1);
  assert.equal(r[0].history, 1);
  assert.equal(r[0].pending, 1);
  assert.equal(r[0].skill, 50);
  assert.equal(r[1].accuracy, 0);
  assert.equal(r[1].skill, -33.33);
  assert.equal(bySymbol([{ ...a, actual: 100 }])[0].skill, null);
});
test('distinguish mentions, multi-stock roundups and unrelated names on both exchanges', () => {
  assert.equal(classifyHeadline('TCS.NS', 'TCS shares jump', []), 'direct');
  assert.equal(classifyHeadline('TCS.BO', 'Tata Consultancy Services earnings', []), 'direct');
  assert.equal(classifyHeadline('INFY.NS', 'Market wrap: Infosys up, TCS down', []), 'related');
  assert.equal(classifyHeadline('INFY.NS', 'Stocks under pressure', [], true), 'related');
  assert.equal(classifyHeadline('ITC.NS', 'ITCLOSE shares jump', []), null);
  assert.equal(classifyHeadline('RELIANCE.NS', 'Reliance Power reports growth', ['RELIANCE.NS'], true), null);
});
test('provider-tagged general coverage cannot contribute to the company score', async (t) => {
  mockToken(t);
  t.mock.method(global, 'fetch', async (url) =>
    url.includes('/v2/news')
      ? Response.json({
          status: 'success',
          data: {
            [getInstrumentKey('TCS.NS')]: [
              'TCS reports profit',
              'Stocks to watch: TCS crash',
              'Banks fall',
            ].map((heading, i) => ({
              heading,
              article_link: 'https://example.com/' + i,
              published_time: Date.now(),
            })),
          },
        })
      : Response.json({ news: [] }),
  );
  const r = await getStockSentiment('TCS.NS');
  assert.equal(r.articles.length, 3);
  assert.equal(r.overall_score, 0.25);
  assert.equal(r.articles[0].match, 'direct');
});
test('push scan requires fresh price, matching stock, correct side and an open session', () => {
  const r = { state: 'armed', symbol: 'TCS.NS', target: 125, side: 'ABOVE' };
  const q = {
    symbol: r.symbol,
    current_price: 125,
    market_status: 'open',
    feed_source: 'Upstox',
    quoted_at: now,
    traded_at: now,
  };
  assert.equal(eligible(r, q, now, []), true);
  assert.equal(eligible({ ...r, side: 'BELOW' }, q, now, []), true);
  assert.equal(eligible({ ...r, side: 'BELOW', target: 120 }, q, now, []), false);
  for (const x of [
    { symbol: 'TCS.BO' },
    { feed_source: 'Yahoo' },
    { stale: true },
    { quoted_at: now - 16000 },
    { traded_at: now - 62000 },
    { current_price: 0 },
  ]) {
    assert.equal(eligible(r, { ...q, ...x }, now, []), false);
  }
  assert.equal(eligible({ ...r, state: 'sent' }, q, now, []), false);
  assert.equal(eligible(r, q, now, [{ date: '2026-12-17', markets: ['NSE'] }]), false);
});
test('push endpoints are restricted to HTTPS browser push services', () => {
  const keys = { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) };
  assert.ok(trustedSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/example', keys }));
  for (const endpoint of [
    'http://fcm.googleapis.com/send',
    'https://example.org/send',
    'https://fcm.googleapis.com.example.org/send',
    'https://fcm.googleapis.com:8443/x',
    'https://user@web.push.apple.com/path',
  ]) {
    assert.equal(trustedSubscription({ endpoint, keys }), false);
  }
  assert.equal(trustedSubscription({ endpoint: 'https://web.push.apple.com/example', keys: {} }), false);
});

test('direction and error must both pass and at least 20 windows are required', () => {
  assert.equal(passesValidation(19, 2, 3, 55), false);
  assert.equal(passesValidation(20, 2, 2, 80), false);
  assert.equal(passesValidation(40, 1, 2, 50), false);
  assert.equal(passesValidation(60, 1, 2, 56), true);
});
test('session and volatility matching needs prior evidence to displace original model', () => {
  const ok = { raw: 0.02, adjusted: 0.011, actual: 0.01 };
  assert.equal(preferContext(Array(7).fill(ok)), false);
  assert.equal(preferContext(Array(24).fill(ok)), true);
  assert.equal(preferContext(Array(24).fill({ ...ok, adjusted: 0.01995 })), false);
});

test('web push request encrypts a notification using an ephemeral test subscriber without sending it', async () => {
  const { randomBytes } = require('node:crypto');
  const web = await import('web-push');
  const subscriber = web.generateVAPIDKeys(),
    keys = web.generateVAPIDKeys();
  const sub = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/local-test',
    keys: { auth: randomBytes(16).toString('base64url'), p256dh: subscriber.publicKey },
  };
  assert.ok(trustedSubscription(sub));
  const r = web.generateRequestDetails(sub, 'local-only-stock-alert', {
    TTL: 120,
    urgency: 'high',
    vapidDetails: { ...keys, subject: 'mailto:qa@example.invalid' },
  });
  assert.equal(r.headers['Content-Encoding'], 'aes128gcm');
  assert.ok(!r.body.includes('local-only-stock-alert'));
});
test('service worker renders the price and opens a same-site stock deep link', async () => {
  const vm = require('node:vm');
  const events = {};
  let shown, opened, finish;
  const self = {
    location: { origin: 'https://example.invalid' },
    addEventListener: (name, fn) => (events[name] = fn),
    registration: {
      showNotification: async (title, options) => {
        shown = { title, options };
      },
    },
    clients: {
      openWindow: async (url) => {
        opened = url;
      },
    },
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/sw.js'), 'utf8'), { self, URL });
  const waitUntil = (p) => {
    finish = p;
  };
  events.push({
    data: { json: () => ({ id: '1', symbol: 'M&M.NS', side: 'ABOVE', price: 123, target: 122 }) },
    waitUntil,
  });
  await finish;
  assert.match(shown.title, /M&M/);
  assert.match(shown.options.body, /123\.00/);
  events.notificationclick({ notification: { close() {}, data: shown.options.data }, waitUntil });
  await finish;
  assert.equal(opened, 'https://example.invalid/?stock=M%26M.NS');
  events.notificationclick({
    notification: { close() {}, data: { symbol: 'https://other.invalid' } },
    waitUntil,
  });
  await finish;
  assert.equal(opened, 'https://example.invalid/');
});
test('scheduled scanner rejects anonymous requests, scans fresh prices once and expires dead subscriptions', async (t) => {
  const input = fs.readFileSync(require.resolve('../app/api/push/route.ts'), 'utf8');
  const code = ts.transpileModule(input, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const config = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://sp-test.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_' + 'x'.repeat(25),
    SP_ALERT_CRON_SECRET: 'y'.repeat(32),
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: 'a'.repeat(87),
    VAPID_PRIVATE_KEY: 'b'.repeat(43),
    VAPID_SUBJECT: 'mailto:test@example.invalid',
    UPSTOX_ACCESS_TOKEN: 'example',
  };
  const calls = [],
    updates = [];
  const rule = {
    symbol: 'TCS.NS',
    target: 99,
    side: 'ABOVE',
    state: 'armed',
    lease: 'example',
    subscription: {
      keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
      endpoint: 'https://web.push.apple.com/mock',
    },
  };
  const records = [
    { ...rule, id: 'sent' },
    { ...rule, id: 'skip', target: 150 },
    { ...rule, id: 'expired' },
    { ...rule, id: 'unsafe', subscription: { endpoint: 'invalid' } },
  ];
  const localRequire = (name) => {
    if (name === 'web-push')
      return {
        sendNotification: async (sub, payload) => {
          const data = JSON.parse(payload);
          calls.push(data.id);
          if (data.id === 'expired') throw { statusCode: 410 };
        },
      };
    if (name === '@/lib/calendar') return { calendar: async () => [] };
    if (name === '@/lib/upstox-service')
      return {
        getInstrumentKey: () => true,
        usableCredential: () => true,
        marketBatch: async () =>
          new Map([
            [
              'TCS.NS',
              {
                symbol: rule.symbol,
                market_status: 'open',
                feed_source: 'Upstox',
                traded_at: now,
                quoted_at: now,
                current_price: 100,
              },
            ],
          ]),
      };
    if (name === '@/lib/sessions') return require('../lib/sessions.ts');
    if (name === '@/lib/push-rules') return require('../lib/push-rules.ts');
    if (name === 'node:crypto') return require(name);
    throw Error('Unexpected test import');
  };
  const db = async (url, init) => {
    assert.equal(init.headers.apikey, config.SUPABASE_SECRET_KEY);
    if (url.endsWith('rpc/sp_claim_push')) return Response.json(records);
    updates.push(JSON.parse(init.body).state);
    return Response.json([]);
  };
  const api = {};
  new Function('exports', 'require', 'process', 'fetch', 'Date', code)(
    api,
    localRequire,
    { env: config },
    db,
    { now: () => now },
  );
  assert.equal((await api.POST(new Request('https://example.invalid/api/push'))).status, 401);
  const r = await api.POST(
    new Request('https://example.invalid/api/push', {
      headers: { Authorization: 'Bearer ' + config.SP_ALERT_CRON_SECRET },
    }),
  );
  assert.equal(r.status, 200);
  assert.equal((await r.json()).sent, 1);
  assert.deepEqual(calls, ['sent', 'expired']);
  assert.deepEqual(updates.sort(), ['expired', 'expired', 'sent']);
});
test('a standalone 15:30 timestamp is not an additional completed five-minute bar', () => {
  const bars = history.slice(0, 75 * 20);
  const last = Date.parse(bars.at(-1).date);
  const stamp = new Date(last + 300000).toISOString();
  bars.push({ ...bars.at(-1), date: stamp, close: 123 });
  const f = generatePrediction(
    'X',
    bars,
    calculateIndicators('X', '1mo', '5m', bars).data,
    15,
    last + 3600000,
  );
  assert.equal(f.as_of, stamp);
  assert.equal(f.current_price, bars.at(-2).close);
  assert.ok(f.history_only);
});

test('watchlist ignores malformed quotes without dropping complete rows', () => {
  const { watchRows } = require('../lib/quote.ts');
  const row = { symbol: 'TCS.NS', current_price: 100, day_change: 0, day_change_pct: 0 };
  assert.deepEqual(watchRows([null, row, { ...row, day_change_pct: undefined }, { ...row, current_price: 0 }]), [row]);
  assert.throws(() => watchRows({}));
});
