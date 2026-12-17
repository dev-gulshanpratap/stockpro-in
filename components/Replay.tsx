'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { simulation } from '@/lib/journal';
import { formatINR } from '@/lib/utils';
import { ist } from '@/lib/quote';
import type { OHLCVBar } from '@/lib/types';
import { Spark } from './IndicesBar';
type Practice = { i: number; side: 1 | -1; price: number; cost: number };
export function Replay({ symbol }: { symbol: string }) {
  const [bars, data] = useState<OHLCVBar[]>([]),
    [i, at] = useState(0),
    [entry, open] = useState<Practice | null>(null),
    [net, total] = useState(0),
    [count, trades] = useState(0),
    [busy, loading] = useState(false),
    [error, failed] = useState(false),
    [bps, cost] = useState('10'),
    [source, provider] = useState('');
  async function start() {
    loading(true);
    failed(false);
    try {
      const h = await api.getHistory(symbol, '1y', '1d');
      const done = h.bars.filter((b) => Date.parse(b.date) + 86400000 < Date.now());
      if (done.length < 26) throw Error();
      data(done);
      provider(h.source || '');
      at(Math.max(20, done.length - 61));
      open(null);
      total(0);
      trades(0);
    } catch {
      failed(true);
    } finally {
      loading(false);
    }
  }
  const current = bars[i],
    end = i >= bars.length - 1;
  const valid = bps.trim() !== '' && Number.isFinite(+bps) && +bps >= 0 && +bps <= 500;
  function act(side?: 1 | -1) {
    const price = bars[i + 1]?.open;
    if (!price || end) return;
    if (entry) {
      total((v) => v + simulation(entry.side, entry.price, price, entry.cost));
      open(null);
      trades((n) => n + 1);
    } else if (side && valid) open({ side, i: i + 1, price, cost: +bps });
    at(i + 1);
  }
  return (
    <div className="panel space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <h3 className="text-lg font-semibold">Market replay · {symbol}</h3>
        <button className="action" disabled={busy} onClick={start}>
          {busy ? 'Loading…' : current ? 'Restart practice' : 'Start replay'}
        </button>
      </div>
      <p className="hint">
        Practice on past daily bars with one virtual share. Entry and exit fill at the next bar’s open. Your
        paper portfolio stays separate. Restart clears this practice run.
      </p>
      {error && <p role="alert">Not enough daily data to replay this symbol.</p>}
      {current && (
        <>
          <div className="flex flex-wrap justify-between items-baseline gap-3">
            <b>{formatINR(current.close)}</b>
            <span className="hint">
              {source} · {ist(Date.parse(current.date)).split(',')[0]} ·{' '}
              {new Date(current.date).getUTCFullYear()} · {bars.length - 1 - i} bars left
            </span>
          </div>
          <div className="relative h-40 gain bg-secondary/30 rounded-xl">
            <Spark data={bars.slice(i - 40 < 0 ? 0 : i - 40, i + 1).map((b) => b.close)} />
          </div>
          <div className="filters">
            <label>
              Cost per side (bps){' '}
              <input
                type="number"
                min="0"
                max="500"
                value={bps}
                disabled={!!entry}
                onChange={(e) => cost(e.target.value)}
              />
            </label>
            {entry ? (
              <button className="action" onClick={() => act()} disabled={end}>
                Exit next open
              </button>
            ) : (
              <>
                {([1, -1] as const).map((s) => (
                  <button
                    key={s}
                    disabled={!valid || i >= bars.length - 2}
                    className="action"
                    onClick={() => act(s)}
                  >
                    {s === 1 ? 'Practice long' : 'Practice short'}
                  </button>
                ))}
              </>
            )}
            <button
              className="text-sm p-2 rounded-lg bg-secondary"
              disabled={end || (!!entry && i === bars.length - 2)}
              onClick={() => at(i + 1)}
            >
              Next day →
            </button>
          </div>
          <p className="text-sm">
            {entry
              ? (entry.side === 1 ? 'Long' : 'Short') +
                ' at ' +
                formatINR(entry.price) +
                ' · Marked P&L ' +
                formatINR(simulation(entry.side, entry.price, current.close, entry.cost))
              : 'Flat'}{' '}
            · Closed {count} · Net P&amp;L {formatINR(net)} {end ? '· Session complete' : ''}
          </p>
        </>
      )}
    </div>
  );
}
