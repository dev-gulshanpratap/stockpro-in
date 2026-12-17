'use client';
import { useState, useEffect } from 'react';
import { MarketHeatmap } from './MarketHeatmap';
import { MarketScreener } from './MarketScreener';
import type { StockSummary } from '@/lib/types';
import { universe } from '@/lib/radar';
import { ist } from '@/lib/quote';

export function Radar({
  summary,
  onSelect,
  enabled,
}: {
  summary: StockSummary | null;
  onSelect: (s: string) => void;
  enabled: boolean;
}) {
  const [snapshot, setSnapshot] = useState<{ quotes: StockSummary[]; updated_at: number } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    let timer: number;
    const update = async () => {
      try {
        const res = await fetch('/api/screeners', {
          cache: 'no-store',
          signal: AbortSignal.timeout(18000),
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (live) {
          setSnapshot(data);
          setFailed(!data.quotes.length);
        }
      } catch {
        if (live) setFailed(true);
      } finally {
        if (live) timer = window.setTimeout(update, 30000);
      }
    };
    update();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [enabled]);
  const book = new Map(snapshot?.quotes.map((q) => [q.symbol, q]));
  if (summary && !summary.stale && !summary.symbol.startsWith('^') && summary.symbol.endsWith('.NS'))
    book.set(summary.symbol, summary);
  const quotes = Array.from(book.values());
  const scope = quotes.filter((q) => universe.some((u) => u.symbol === q.symbol));
  const up = scope.filter((q) => q.day_change > 0).length,
    down = scope.filter((q) => q.day_change < 0).length,
    flat = scope.length - up - down;
  return (
    <>
      <p role="status" className="text-sm text-muted-foreground">
        {!enabled
          ? 'Paused'
          : failed
            ? 'Radar update failed'
            : !snapshot
              ? 'Loading radar…'
              : 'Radar updated ' + ist(snapshot.updated_at)}
        {' · '}Upstox or delayed Yahoo quotes. Missing quotes are omitted.
      </p>
      {!!scope.length && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center gap-4 flex-wrap text-sm">
            <h3 className="font-semibold">Market breadth</h3>
            <span className="gain">{up} rising</span>
            <span className="loss">{down} falling</span>
            <span className="text-muted-foreground">{flat} flat</span>
            <span className="hint ml-auto">
              Heatmap coverage · {scope.length} / {universe.length}
            </span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-slate-500">
            <div className="bg-emerald-400" style={{ width: (100 * up) / scope.length + '%' }} />
            <div
              className="bg-rose-400"
              style={{ width: (100 * down) / scope.length + '%', marginLeft: 'auto' }}
            />
          </div>
        </div>
      )}
      <MarketHeatmap quotes={quotes} onSelectStock={onSelect} />
      <MarketScreener quotes={quotes} onSelectStock={onSelect} />
    </>
  );
}
