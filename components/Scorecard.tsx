'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { capture, settle, score, bySymbol, hit, type Entry } from '@/lib/journal';
import type { PredictionResponse } from '@/lib/types';
import { api } from '@/lib/api';
import { ist, positive } from '@/lib/quote';
import { formatINR } from '@/lib/utils';
import { istDate } from '@/lib/sessions';
const store = 'sp_forecast_journal_v3';
function read(): Entry[] {
  const r = JSON.parse(localStorage.getItem(store) || '[]');
  if (!Array.isArray(r)) throw Error();
  return r
    .filter(
      (x) =>
        x &&
        typeof x.id === 'string' &&
        typeof x.source === 'string' &&
        typeof x.signal === 'string' &&
        /^[A-Z0-9^][A-Z0-9.&_-]{0,47}$/.test(x.symbol) &&
        [x.created, x.due, x.base, x.target, x.minutes].every(positive),
    )
    .slice(0, 1500);
}
export function useJournal() {
  const [entries, set] = useState<Entry[]>([]),
    [warning, warn] = useState(''),
    [busy, working] = useState(false);
  const lock = useRef(false);
  const refresh = useCallback(async () => {
    if (lock.current || document.hidden) return;
    lock.current = true;
    try {
      let rows = read();
      set(rows);
      const now = Date.now();
      const due = Array.from(
        new Set(
          rows
            .filter((x) => !x.historical && !x.actual && now >= x.due + 15000 && now - x.due < 26 * 86400000)
            .sort((a, b) => a.due - b.due)
            .map((x) => x.symbol),
        ),
      );
      if (!due.length) return;
      working(true);
      let failed = false;
      for (const s of due) {
        try {
          const h = await api.getHistory(s, '1mo', '5m');
          const last = read();
          rows = settle(last, h, Date.now());
          if (rows.some((r, i) => r !== last[i])) {
            localStorage.setItem(store, JSON.stringify(rows));
            set(rows);
          }
        } catch {
          failed = true;
        }
      }
      warn(failed ? 'Some results are unavailable. They will be checked again.' : '');
    } catch {
      warn('Journal storage unavailable in this browser.');
    } finally {
      lock.current = false;
      working(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('storage', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [refresh]);
  function save(p: PredictionResponse) {
    try {
      const item = capture(p),
        rows = read();
      if (rows.some((r) => r.id === item.id)) return;
      const updated = [item, ...rows].slice(0, 1500);
      localStorage.setItem(store, JSON.stringify(updated));
      set(updated);
    } catch {
      warn('This forecast could not be saved. Check browser storage.');
    }
  }
  return { entries, warning, save, refresh, busy };
}
function csv(rows: Entry[]) {
  const header = [
    'Symbol',
    'Created UTC',
    'Minutes',
    'Feed',
    'Base',
    'Forecast',
    'Due UTC',
    'Actual',
    'Result',
    'Paper signal',
    'Model',
  ];
  const content = rows.map((r) => [
    r.symbol,
    new Date(r.created).toISOString(),
    r.minutes,
    r.source,
    r.base,
    r.target,
    new Date(r.due).toISOString(),
    r.actual ?? '',
    outcome(r),
    r.signal,
    r.model ?? '3.0',
  ]);
  const text = [header, ...content]
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(x)
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'stockprophet-forecasts.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const outcome = (r: Entry) =>
  r.historical
    ? 'Historical'
    : r.actual != null
      ? hit(r)
        ? 'Correct'
        : 'Miss'
      : Date.now() < r.due
        ? 'Pending'
        : Date.now() - r.due >= 26 * 86400000
          ? 'Unresolved'
          : 'Awaiting candle';
export function Scorecard({
  journal,
  selected,
}: {
  journal: ReturnType<typeof useJournal>;
  selected: string;
}) {
  const [days, period] = useState(30),
    [minutes, horizon] = useState(0),
    [symbol, pick] = useState('');
  const [version, model] = useState('');
  const now = Date.now();
  const scoped = journal.entries.filter(
    (r) =>
      (!version || (r.model ?? '3.0') === version) &&
      (!minutes || r.minutes === minutes) &&
      (days === 1 ? istDate(r.created) === istDate(now) : r.created >= now - days * 86400000),
  );
  const filtered = scoped.filter((r) => !symbol || symbol === r.symbol);
  const groups = bySymbol(scoped);
  const m = score(filtered);
  return (
    <div className="panel space-y-4">
      <div className="flex gap-3 items-center justify-between flex-wrap">
        <h3 className="font-semibold text-lg">Forecast history</h3>
        <div className="flex gap-3 text-xs text-violet-300">
          <button disabled={journal.busy} onClick={journal.refresh}>
            {journal.busy ? 'Checking…' : 'Check results'}
          </button>
          <button disabled={!filtered.length} onClick={() => csv(filtered)}>
            Export CSV
          </button>
        </div>
      </div>
      <div className="filters">
        <select aria-label="History symbol" value={symbol} onChange={(e) => pick(e.target.value)}>
          <option value="">All stocks</option>
          {Array.from(new Set([selected, ...journal.entries.map((r) => r.symbol)])).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select aria-label="History window" value={days} onChange={(e) => period(+e.target.value)}>
          {[1, 7, 30, 90].map((d) => (
            <option value={d} key={d}>
              {d === 1 ? 'Today' : d + ' days'}
            </option>
          ))}
        </select>
        <select aria-label="History horizon" value={minutes} onChange={(e) => horizon(+e.target.value)}>
          {[0, 5, 10, 15, 30, 60, 120].map((m) => (
            <option value={m} key={m}>
              {m ? m + ' min' : 'All horizons'}
            </option>
          ))}
        </select>
        <select aria-label="Model version" value={version} onChange={(e) => model(e.target.value)}>
          <option value="">All versions</option>
          <option value="3.1">v3.1 · Adaptive</option>
          <option value="3.0">v3.0 · Original</option>
        </select>
      </div>
      <section className="by-stock" aria-label="Stock accuracy dashboard">
        <header>
          <div>
            <small>FORWARD RESULTS</small>
            <h4>Accuracy by stock</h4>
          </div>
          <button className="action" disabled={!scoped.length} onClick={() => csv(scoped)}>
            All stocks CSV
          </button>
        </header>
        <p className="hint">
          Compare stocks in this period, horizon and version. Select a row to filter the history below. Lower
          mean absolute error (MAE) is better.
        </p>
        {!groups.length && (
          <p className="p-3 text-sm">
            Your first saved forecast will appear here. Scores need a matching closing candle.
          </p>
        )}
        <div className="accuracy-rows">
          {groups.map((g) => (
            <button
              className="accuracy-row"
              key={g.symbol}
              aria-pressed={symbol === g.symbol}
              onClick={() => pick(symbol === g.symbol ? '' : g.symbol)}
            >
              <span>
                <b>{g.symbol}</b>
                <small>
                  {g.correct}/{g.n} correct · {g.pending} unscored · {g.history} historical
                </small>
              </span>
              <span>
                <b>{g.accuracy == null ? '—' : g.accuracy + '%'}</b>
                <small>{!g.n ? 'Awaiting results' : g.n < 20 ? 'Small sample' : 'Direction'}</small>
                <i className="meter">
                  <i style={{ width: (g.accuracy ?? 0) + '%' }} />
                </i>
              </span>
              <span>
                <b>{g.error == null ? '—' : formatINR(g.error)}</b>
                <small>Model MAE</small>
              </span>
              <span>
                <b>{g.baseline == null ? '—' : formatINR(g.baseline)}</b>
                <small>Unchanged MAE</small>
              </span>
              <span>
                <b className={g.skill == null ? '' : g.skill >= 0 ? 'gain' : 'loss'}>
                  {g.skill == null ? '—' : (g.skill > 0 ? '+' : '') + g.skill + '%'}
                </b>
                <small>Error reduction</small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          ['Saved', filtered.length],
          ['Correct / scored', m.correct + ' / ' + m.n],
          ['Direction accuracy', m.accuracy == null ? '—' : m.accuracy + '%'],
          ['Mean absolute error', m.error == null ? '—' : formatINR(m.error)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-secondary/60 p-3">
            <small className="block text-muted-foreground">{k}</small>
            <b className="text-lg">{v}</b>
          </div>
        ))}
      </div>
      {journal.warning && (
        <p role="alert" className="notice">
          {journal.warning}
        </p>
      )}
      {filtered.length ? (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                {['Stock', 'Horizon', 'Target time', 'Reference', 'Forecast', 'Actual', 'Result'].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>{r.symbol}</td>
                  <td>{r.minutes}m</td>
                  <td>{ist(r.due)}</td>
                  <td>{r.base}</td>
                  <td>{r.target}</td>
                  <td>{r.actual ?? '—'}</td>
                  <td>{outcome(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="hint">Generate a forecast to save the first observation for these filters.</p>
      )}
      <p className="hint">
        Each stock, provider and forecast window counts once. Results use the matching five-minute close,
        including forecasts with a WAIT signal. Historical scenarios are excluded.{' '}
        {m.baseline != null &&
          'An unchanged-price baseline had a mean error of ' + formatINR(m.baseline) + '. '}
        This browser keeps the latest 1,500 entries. Checks run while the page is visible and on return for up
        to 26 days. Direction accuracy is not a trading win rate.
      </p>
    </div>
  );
}
