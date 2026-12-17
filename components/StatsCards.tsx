'use client';
import type { StockSummary } from '@/lib/types';
import { formatINR, formatNumber } from '@/lib/utils';
import { positive } from '@/lib/quote';

export function StatsCards({
  summary: q,
  loading,
  live,
}: {
  summary: StockSummary | null;
  loading: boolean;
  live: boolean;
}) {
  if (!q) return loading ? <div className="h-20 animate-pulse bg-muted rounded-xl" /> : null;
  const inr = (n: number) => (positive(n) ? formatINR(n) : '—');
  const rows = [
    ['Previous close', inr(q.previous_close)],
    ['Open', inr(q.open_price)],
    ['Day range', inr(q.day_low) + ' – ' + inr(q.day_high)],
    ['52-week range', inr(q.week_52_low) + ' – ' + inr(q.week_52_high)],
    ['Volume · ' + q.feed_source, q.volume ? formatNumber(q.volume) : '—'],
    ...(q.pe_ratio != null
      ? [['P/E', q.pe_ratio.toFixed(2)]]
      : [['Day spread', positive(q.day_high) && positive(q.day_low) ? inr(q.day_high - q.day_low) : '—']]),
  ];
  const total = (q.bid_qty || 0) + (q.ask_qty || 0);
  const bid = total ? Math.round(((q.bid_qty || 0) * 100) / total) : 0;
  return (
    <div>
      <dl className="stat-strip">
        {rows.map(([k, v]) => (
          <div key={k} className="border rounded-xl p-3 bg-card">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {live && total > 0 && (
        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
          <span>Bid qty {bid}%</span>
          <div className="h-1.5 flex-1 bg-rose-400 rounded overflow-hidden">
            <div className="bg-emerald-400 h-full" style={{ width: bid + '%' }} />
          </div>
          <span>Ask qty {100 - bid}%</span>
        </div>
      )}
    </div>
  );
}
