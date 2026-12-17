'use client';
import { useState, useEffect, useId } from 'react';
import { api } from '@/lib/api';
import { formatPercent } from '@/lib/utils';
import { ist } from '@/lib/quote';
import type { StockSummary } from '@/lib/types';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { MARKET_INDICES } from '@/lib/stocks-db';

export function Spark({ data }: { data: number[] }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (data.length < 2) return null;
  const min = Math.min(...data),
    diff = Math.max(...data) - min;
  const line = data
    .map(
      (x, i) =>
        (i ? 'L' : 'M') +
        ((i * 96) / (data.length - 1)).toFixed(1) +
        ',' +
        (diff ? 31 - (27 * (x - min)) / diff : 17).toFixed(1),
    )
    .join('');
  return (
    <svg className="spark" viewBox="0 0 96 37" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity=".32" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + 'L96,37H0Z'} fill={'url(#' + id + ')'} />
      <path
        d={line}
        stroke="currentColor"
        strokeWidth="1.65"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
type IndexRow = {
  symbol: string;
  name: string;
  value: number | null;
  change_pct?: number;
  source?: string;
  asOf?: number;
};
export function IndicesBar({
  onSelectIndex,
  enabled,
  summary,
}: {
  onSelectIndex: (symbol: string) => void;
  enabled: boolean;
  summary: StockSummary | null;
}) {
  const [rows, setRows] = useState<IndexRow[] | null>(null),
    [trends, setTrends] = useState<Record<string, number[]>>({});
  useEffect(() => {
    if (!enabled) return;
    let active = true,
      timer: number;
    async function load() {
      const result = await api.getIndices().catch(() => []);
      if (!active) return;
      setRows(result);
      timer = window.setTimeout(load, summary?.market_status === 'closed' ? 180000 : 30000);
    }
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [enabled, summary?.market_status]);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const fetchLines = () =>
      fetch('/api/trends', { signal: AbortSignal.timeout(20000) })
        .then((r) => r.json())
        .then((x) => {
          if (active) setTrends(x);
        })
        .catch(() => {});
    void fetchLines();
    const id = setInterval(fetchLines, 900000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [enabled]);
  return (
    <div className="benchmarks" aria-label="Market indices">
      {MARKET_INDICES.map((i) => {
        const r = rows?.find((r) => r.symbol === i.symbol),
          q = summary?.symbol === i.symbol ? summary : null;
        const pct = q?.day_change_pct ?? r?.change_pct,
          price = q?.current_price ?? r?.value;
        const up = (pct ?? 0) >= 0,
          Icon = up ? ArrowUpRight : ArrowDownRight;
        return (
          <button
            key={i.symbol}
            className={'benchmark ' + (up ? 'gain' : 'loss')}
            onClick={() => onSelectIndex(i.symbol)}
            title={
              (q?.feed_source || r?.source || 'No quote') +
              ' · ' +
              ist(q?.traded_at || r?.asOf) +
              ' · Trend shows up to 20 daily closes'
            }
          >
            <span>{i.name.replace('NIFTY MIDCAP 50', 'Midcap 50')}</span>
            <strong>
              {price?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '—'}
            </strong>
            <small>
              {pct !== undefined ? (
                <>
                  <Icon size={13} />
                  {formatPercent(pct)}
                  {(q?.feed_source || r?.source)?.includes('Daily close') ? ' EOD' : ''}
                </>
              ) : rows ? (
                'Unavailable'
              ) : enabled ? (
                'Loading…'
              ) : (
                'Paused'
              )}
            </small>
            {price && <Spark data={trends[i.symbol] || []} />}
          </button>
        );
      })}
    </div>
  );
}
