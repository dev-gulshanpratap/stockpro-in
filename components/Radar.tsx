'use client';
import { useState, useEffect } from 'react';
import { MarketHeatmap } from './MarketHeatmap';
import { MarketScreener } from './MarketScreener';
import type { StockSummary } from '@/lib/types';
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
      <MarketHeatmap quotes={quotes} onSelectStock={onSelect} />
      <MarketScreener quotes={quotes} onSelectStock={onSelect} />
    </>
  );
}
