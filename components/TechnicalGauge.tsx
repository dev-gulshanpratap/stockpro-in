'use client';
import { useState, useEffect } from 'react';
import type { IndicatorData } from '@/lib/types';
import { api } from '@/lib/api';
import { ist } from '@/lib/quote';

const series = [
  ['5m', '5d'],
  ['15m', '5d'],
  ['1h', '1mo'],
  ['1d', '1y'],
];
export function TechnicalGauge({ symbol, enabled }: { symbol: string; enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<((IndicatorData & { source?: string }) | null)[]>([]);
  useEffect(() => {
    if (!open || !enabled) return;
    let live = true;
    let timer: number;
    const load = async () => {
      const data = await Promise.all(
        series.map(([i, p]) =>
          api
            .getIndicators(symbol, p, i)
            .then((x) => (x.data.length ? { ...x.data.at(-1)!, source: x.source } : null))
            .catch(() => null),
        ),
      );
      if (live) {
        setRows(data);
        timer = window.setTimeout(load, 65000);
      }
    };
    load();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [symbol, open, enabled]);
  useEffect(() => setRows([]), [symbol]);
  return (
    <details className="panel" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="font-semibold cursor-pointer">Multi-timeframe indicators · {symbol}</summary>
      <div className="overflow-x-auto">
        <table className="mt-4 w-full text-sm whitespace-nowrap text-left">
          <thead className="text-muted-foreground">
            <tr>
              {['Interval', 'EMA 9 / 21', 'RSI 14', 'MACD histogram', 'Source · bar start'].map((k) => (
                <th key={k} className="py-2 pr-5">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {series.map(([i], index) => {
              const row = rows[index];
              return (
                <tr className="border-t" key={i}>
                  <td className="py-3">{i}</td>
                  <td>
                    {row?.ema_9 ?? '—'} / {row?.ema_21 ?? '—'}
                  </td>
                  <td>{row?.rsi ?? '—'}</td>
                  <td>{row?.macd_histogram ?? '—'}</td>
                  <td>
                    {row
                      ? (row.source || '') + ' · ' + ist(Date.parse(row.date))
                      : !enabled
                        ? 'Paused'
                        : rows.length
                          ? 'Unavailable'
                          : 'Loading…'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
