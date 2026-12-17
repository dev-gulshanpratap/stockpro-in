import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { feedState } from '@/lib/quote';
import type { StockSummary, HistoryResponse, IndicatorResponse } from '@/lib/types';

export function useStockData(ticker: string, period: string, interval: string, autoRefresh = false) {
  const [price, setPrice] = useState<StockSummary | null>(null);
  const [series, setSeries] = useState<{ history: HistoryResponse; indicators: IndicatorResponse } | null>(
    null,
  );
  const [error, setError] = useState(false);
  const [chartError, setChartError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 3000);
    return () => window.clearInterval(clock);
  }, []);
  useEffect(() => {
    let active = true;
    let timer: number;
    const same =
      series?.history.symbol === ticker &&
      series.history.period === period &&
      series.history.interval === interval;
    if (!autoRefresh && same) return;
    if (!same) {
      setSeries(null);
      setLoading(true);
    }
    setChartError(false);
    const refresh = async () => {
      try {
        const res = await api.getStockBundle(ticker, period, interval);
        if (!active) return;
        setSeries({ history: res.history, indicators: res.indicators });
        setChartError(!res.history.bars.length);
        if (autoRefresh)
          setPrice((p) =>
            p?.symbol === ticker && (p.quoted_at || 0) >= (res.summary.quoted_at || 0) ? p : res.summary,
          );
      } catch {
        if (!active) return;
        setChartError(true);
      } finally {
        if (active) {
          setLoading(false);
          if (autoRefresh) timer = window.setTimeout(refresh, 60000);
        }
      }
    };
    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ticker, period, interval, retry, autoRefresh]);

  useEffect(() => {
    let active = true;
    let timer: number;
    async function poll() {
      try {
        const q = await api.getSummary(ticker);
        if (!active) return;
        setPrice((p) =>
          p?.symbol === ticker && p.feed_source === q.feed_source && (p.quoted_at || 0) > (q.quoted_at || 0)
            ? p
            : q,
        );
        setError(false);
        setNow(Date.now());
      } catch {
        if (active) setError(true);
      } finally {
        if (active && autoRefresh) timer = window.setTimeout(poll, 3000);
      }
    }
    // Pausing keeps the displayed snapshot. A symbol change still needs its first quote.
    if (autoRefresh || price?.symbol !== ticker) poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ticker, autoRefresh, retry]);
  const summary = price?.symbol === ticker ? price : null;
  const visible =
    series?.history.symbol === ticker &&
    series.history.period === period &&
    series.history.interval === interval
      ? series
      : null;
  const status = feedState(summary, autoRefresh, error, now);
  return {
    summary,
    history: visible?.history,
    indicators: visible?.indicators,
    loading,
    error,
    chartError,
    status,
    now,
    reload: () => setRetry((n) => n + 1),
  };
}
