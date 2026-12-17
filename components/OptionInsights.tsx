'use client';
import { useState, useEffect } from 'react';
import type { ChainSummary } from '@/lib/options';
import { ist } from '@/lib/quote';
import { formatINR } from '@/lib/utils';
export function OptionInsights() {
  const [all, setAll] = useState(false),
    [greeks, setGreeks] = useState(false);
  const [index, setIndex] = useState('NIFTY 50');
  const [expiry, setExpiry] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<(ChainSummary & { dates: string[] }) | null>();
  useEffect(() => {
    let active = true;
    setData(undefined);
    fetch('/api/options?' + new URLSearchParams({ index, expiry }), {
      cache: 'no-store',
      signal: AbortSignal.timeout(13000),
    })
      .then((r) => r.json())
      .then((x) => {
        if (active) setData(x.chain ?? null);
      })
      .catch(() => {
        if (active) setData(null);
      });
    return () => {
      active = false;
    };
  }, [index, expiry, attempt]);
  const view = data?.symbol === index && (!expiry || expiry === data.expiry) ? data : null;
  const atm = view?.rows.reduce((a, b) =>
    Math.abs(b.strike - view.spot) < Math.abs(a.strike - view.spot) ? b : a,
  ).strike;
  const nearest = view?.rows.findIndex((r) => r.strike === atm) ?? 0;
  const visible = all ? view?.rows : view?.rows.slice(Math.max(0, nearest - 5), nearest + 6);
  const titles = greeks
    ? ['Call Γ', 'Vega', 'Theta', 'IV', 'Call Δ', 'Strike', 'Put Δ', 'IV', 'Theta', 'Vega', 'Put Γ']
    : ['Call vol', 'Call ΔOI', 'Call OI', 'Call LTP', 'Strike', 'Put LTP', 'Put OI', 'Put ΔOI', 'Put vol'];
  return (
    <div className="panel space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <h3 className="font-bold">Index option chain</h3>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select
            className="rounded-lg p-2 bg-secondary"
            aria-label="Index"
            value={index}
            onChange={(e) => {
              setIndex(e.target.value);
              setExpiry('');
            }}
          >
            <option>NIFTY 50</option>
            <option>BANK NIFTY</option>
          </select>
          {view && (
            <label>
              Expiry{' '}
              <select
                className="rounded-lg p-2 bg-secondary"
                value={view.expiry}
                onChange={(e) => setExpiry(e.target.value)}
              >
                {view.dates.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
          )}
          <button
            className="text-teal-300"
            onClick={() => {
              if (!view) setExpiry('');
              setAttempt((t) => t + 1);
            }}
          >
            Refresh
          </button>
        </div>
      </div>
      {view ? (
        <>
          <p className="text-sm text-muted-foreground">
            Upstox · Retrieved {ist(view.asOf)} · Spot {formatINR(view.spot)}
          </p>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['Put / call OI', view.pcr],
              ['Max pain', view.maxPain],
              ['Peak put OI strike', view.putPeak],
              ['Peak call OI strike', view.callPeak],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-secondary/40 p-3">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-semibold">{v ?? '—'}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-3 flex-wrap text-xs">
            <button className={greeks ? '' : 'action'} onClick={() => setGreeks(false)}>
              Open interest
            </button>
            <button className={greeks ? 'action' : ''} onClick={() => setGreeks(true)}>
              Option Greeks
            </button>
            <button className="ml-auto text-violet-300" onClick={() => setAll((v) => !v)}>
              {all ? 'Near spot' : 'All ' + view.rows.length + ' strikes'}
            </button>
          </div>
          <div className="data-table" key={String(greeks) + all + view.expiry}>
            <table>
              <thead>
                <tr>
                  {titles.map((x, i) => (
                    <th key={i}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible?.map((r) => (
                  <tr
                    key={r.strike}
                    style={r.strike === atm ? { background: '#8878ff25', color: '#c8c1ff' } : undefined}
                  >
                    {(greeks
                      ? [
                          r.call.gamma,
                          r.call.vega,
                          r.call.theta,
                          r.call.iv,
                          r.callDelta,
                          r.strike,
                          r.putDelta,
                          r.put.iv,
                          r.put.theta,
                          r.put.vega,
                          r.put.gamma,
                        ]
                      : [
                          r.call.volume,
                          r.call.change,
                          r.calls,
                          r.call.ltp,
                          r.strike,
                          r.put.ltp,
                          r.puts,
                          r.put.change,
                          r.put.volume,
                        ]
                    ).map((v, i) => (
                      <td
                        key={i}
                        style={titles[i] === 'Strike' ? { fontWeight: 700, background: '#9585ff1c' } : {}}
                      >
                        {v == null ? '—' : v.toLocaleString('en-IN', { maximumFractionDigits: 6 })}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">
            Nearest strike {atm}. ΔOI compares current and previous open interest. Gaps indicate missing
            provider values. Scroll the table for both sides.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {data === undefined
            ? 'Checking available expiries…'
            : 'Option chain unavailable. A valid Upstox connection and complete open interest data are required.'}
        </p>
      )}
    </div>
  );
}
