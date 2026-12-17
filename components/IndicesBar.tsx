'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatPercent } from '@/lib/utils';
import type { StockSummary } from '@/lib/types';

type IndexRow = { symbol: string; name: string; value: number; change_pct: number; source: string };
export function IndicesBar({
  enabled,
  onSelectIndex,
  summary,
}: {
  enabled: boolean;
  onSelectIndex: (s: string) => void;
  summary: StockSummary | null;
}) {
  const [rows, setRows] = useState<IndexRow[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    let timer: number;
    async function load() {
      const data = await api.getIndices().catch(() => []);
      if (current) {
        setRows(data);
        timer = window.setTimeout(load, 30000);
      }
    }
    load();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [enabled]);
  return (
    <div className="flex gap-2 overflow-x-auto py-1">
      {!rows?.length && (
        <p className="text-sm text-muted-foreground">
          {!enabled ? 'Indices paused' : rows ? 'Index quotes unavailable' : 'Loading indices…'}
        </p>
      )}
      {rows?.map((r) => {
        const q = summary?.symbol === r.symbol ? summary : null;
        const pct = q?.day_change_pct ?? r.change_pct;
        return (
          <button
            type="button"
            key={r.symbol}
            onClick={() => onSelectIndex(r.symbol)}
            className="min-w-[142px] sm:min-w-[160px] flex-1 text-left rounded-xl border bg-card px-2.5 sm:px-3 py-1 sm:py-2 text-xs hover:border-teal-300"
          >
            <span className="text-muted-foreground">{r.name}</span>
            <div className="flex gap-2 justify-between sm:mt-1 items-center font-semibold tabular-nums">
              <span className="text-sm">
                {(q?.current_price ?? r.value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
              <span className={pct < 0 ? 'text-rose-400' : 'text-teal-300'}>{formatPercent(pct)}</span>
            </div>
            <span className="text-[10px] text-muted-foreground">
              {enabled ? (q?.feed_source || r.source) + ' snapshot' : 'Paused'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
