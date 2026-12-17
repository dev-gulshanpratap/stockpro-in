'use client';
import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Star,
  Activity,
  ChevronsUpDown,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Minimize2,
} from 'lucide-react';
import { formatINR, formatPercent } from '@/lib/utils';
import { ist, watchRows } from '@/lib/quote';
import type { OHLCVBar, StockSummary, IndicatorData } from '@/lib/types';
import { api } from '@/lib/api';
import { candleStudy } from '@/lib/study';
export function Avatar({ symbol }: { symbol: string }) {
  const code = symbol.replace(/\.(BO|NS)$/, '').replace('^', '');
  const logos: Record<string, [string, string]> = {
    RELIANCE: ['#274f98', 'R'],
    TCS: ['#7c4099', 'T'],
    HDFCBANK: ['#2869b6', 'H'],
    IRFC: ['#008b88', 'IR'],
    HAL: ['#ae5917', 'H'],
    INFY: ['#008cbe', 'I'],
    TMPV: ['#266994', 'TM'],
    SBIN: ['#1362c6', 'S'],
  };
  const [color, letter] = logos[code] || ['#484b77', code.slice(0, 2)];
  return (
    <span className="company" aria-hidden style={{ backgroundColor: color }}>
      {code === 'RELIANCE' ? (
        <svg viewBox="0 0 40 40">
          <path d="M9 27V10h12c9 0 12 12 2 15l7 9h-7l-8-12h6c4 0 4-7 0-7h-6v12z" fill="#ffda88" />
        </svg>
      ) : code === 'HDFCBANK' ? (
        <span className="hdfc" />
      ) : (
        letter
      )}
    </span>
  );
}

export function WatchCard({
  watch,
  selected,
  summary,
  enabled,
  choose,
  hi,
}: {
  watch: string[];
  selected: string;
  summary: StockSummary | null;
  enabled: boolean;
  choose: (s: string) => void;
  hi: boolean;
}) {
  const [quotes, set] = useState<StockSummary[]>([]),
    [failed, error] = useState(false),
    [sort, order] = useState(0);
  const key = watch.slice(0, 40).join(',');
  const closed = summary?.market_status === 'closed';
  useEffect(() => {
    if (!enabled || !key) return;
    let live = true,
      timer: number;
    const load = async () => {
      try {
        const res = await fetch('/api/watch?symbols=' + encodeURIComponent(key), {
          cache: 'no-store',
          signal: AbortSignal.timeout(14000),
        });
        if (!res.ok) throw Error();
        const rows = watchRows(await res.json());
        if (live) {
          set(rows);
          error(!rows.length);
        }
      } catch {
        if (live) error(true);
      } finally {
        if (live) timer = window.setTimeout(load, closed ? 180000 : 30000);
      }
    };
    void load();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, enabled, closed]);
  const book = new Map(quotes.map((q) => [q.symbol, q]));
  if (summary) book.set(summary.symbol, summary);
  const rows = watch
    .slice()
    .sort((a, b) =>
      sort === 1
        ? (book.get(b)?.day_change_pct ?? -Infinity) - (book.get(a)?.day_change_pct ?? -Infinity)
        : sort === 2
          ? a.localeCompare(b)
          : 0,
    );
  const avail = watch.flatMap((k) => (book.has(k) ? [book.get(k)!] : [])),
    up = avail.filter((q) => q.day_change > 0).length,
    down = avail.filter((q) => q.day_change < 0).length;
  return (
    <div className="watch card">
      <div className="card-head">
        <h3>
          <Star size={17} />
          {hi ? 'वॉचलिस्ट' : 'My watchlist'} <em>{watch.length}</em>
        </h3>
        <button
          aria-label="Find a stock"
          title="Search, then tap the star to save"
          onClick={() => document.getElementById('stock-search')?.focus()}
        >
          <Plus size={18} />
        </button>
      </div>
      <button className="watch-label" onClick={() => order((sort + 1) % 3)} title="Change sort order">
        <span>
          {['Symbol', 'Top movers', 'A to Z'][sort]} <ChevronsUpDown size={12} />
        </span>
        <span>Last price</span>
        <span>Day %</span>
      </button>
      <div className="watch-list">
        {rows.map((k) => {
          const q = book.get(k),
            code = k.replace(/\.(NS|BO)$/, '');
          return (
            <button
              className={'watch-item ' + (k === selected ? 'selected' : '')}
              key={k}
              onClick={() => choose(k)}
              title={(q?.name || k) + ' · ' + (q?.feed_source || 'No quote') + ' · ' + ist(q?.traded_at)}
            >
              <span>
                <Avatar symbol={k} />
                <b>{code}</b>
              </span>
              <span>
                {q
                  ? q.current_price.toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '—'}
              </span>
              <span className={!q ? '' : q.day_change >= 0 ? 'gain' : 'loss'}>
                {q ? formatPercent(q.day_change_pct) : '—'}
              </span>
            </button>
          );
        })}
      </div>
      {!watch.length && (
        <p className="p-5 text-sm text-muted-foreground">Tap the star next to a stock to add it here.</p>
      )}
      {watch.length > 40 && (
        <p className="px-4 py-2 text-xs">First 40 saved symbols refresh automatically.</p>
      )}
      <div className="watch-foot">
        {!enabled
          ? 'Paused'
          : failed
            ? 'Updates unavailable'
            : avail.length + ' of ' + watch.length + ' quotes'}
        <span>
          <i className="gain">{up} ↑</i>
          <i className="loss">{down} ↓</i>
        </span>
      </div>
    </div>
  );
}

export function Study({
  bars,
  ind,
  interval,
  hi,
}: {
  bars: OHLCVBar[];
  ind: IndicatorData[];
  interval: string;
  hi: boolean;
}) {
  const info = useMemo(() => candleStudy(bars), [bars]);
  const rsi = ind.at(-1)?.rsi;
  return (
    <div className="study card">
      <div className="card-head">
        <h3>
          <Activity size={18} />
          {hi ? 'तकनीकी संकेत' : 'Technicals'}
        </h3>
        <small>{interval} bars</small>
      </div>
      {info ? (
        <div className="study-body">
          <div className="flex justify-between">
            <span>RSI (14)</span>
            <b>{rsi?.toFixed(1) ?? '—'}</b>
          </div>
          <div className="rsi">
            {rsi != null && <i style={{ left: Math.min(100, Math.max(0, rsi)) + '%' }} />}
          </div>
          <div className="range-sub">
            <span>0</span>
            <span>30</span>
            <span>70</span>
            <span>100</span>
          </div>
          <div className="levels">
            <span>
              Support<b className="gain">{formatINR(info.support)}</b>
            </span>
            <span>
              Resistance<b className="loss">{formatINR(info.resistance)}</b>
            </span>
          </div>
          <div className="pattern">
            <BarChart3 size={16} />
            {info.pattern}
          </div>
          <p>Range of {info.count} prior bars. Last candle may still change.</p>
        </div>
      ) : (
        <p className="p-5 text-sm text-muted-foreground">At least three bars needed.</p>
      )}
    </div>
  );
}
