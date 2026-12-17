'use client';
import { useState, useEffect } from 'react';
import type { ChainSummary } from '@/lib/options';
import { ist } from '@/lib/quote';
import { formatINR } from '@/lib/utils';
export function OptionInsights() {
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
          <details>
            <summary className="cursor-pointer">View strikes and deltas</summary>
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-right text-sm whitespace-nowrap">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    {['Call Δ', 'Call OI', 'Strike', 'Put OI', 'Put Δ'].map((x) => (
                      <th className="p-2" key={x}>
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.rows.map((r) => (
                    <tr className="border-t" key={r.strike}>
                      {[r.callDelta, r.calls, r.strike, r.puts, r.putDelta].map((n, i) => (
                        <td key={i} className="p-2">
                          {n ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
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
