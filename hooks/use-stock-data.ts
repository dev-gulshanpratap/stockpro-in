import { useEffect, useState } from 'react';
import { schedule, type Holiday } from '@/lib/sessions';
import { api } from '@/lib/api';
import { feedState, quoteNumbers } from '@/lib/quote';
import type { StockSummary, HistoryResponse, IndicatorResponse } from '@/lib/types';

export function useStockData(
  ticker: string,
  period: string,
  interval: string,
  autoRefresh = false,
  days: Holiday[] = [],
  stream = false,
) {
  const [visibleTab, setVisibleTab] = useState(true);
  useEffect(() => {
    const change = () => setVisibleTab(!document.hidden);
    change();
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  autoRefresh = autoRefresh && visibleTab;
  const [price, setPrice] = useState<StockSummary | null>(null);
  const [series, setSeries] = useState<{ history: HistoryResponse; indicators: IndicatorResponse } | null>(
    null,
  );
  const [error, setError] = useState(false);
  const [chartError, setChartError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(Date.now);
  const session = schedule(now, ticker, days);
  const delay = session.status === 'closed' ? 60000 : session.status === 'pre-market' ? 15000 : 3000;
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
      } catch {
        if (!active) return;
        setChartError(true);
      } finally {
        if (active) {
          setLoading(false);
          if (autoRefresh) timer = window.setTimeout(refresh, delay === 60000 ? 300000 : 60000);
        }
      }
    };
    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ticker, period, interval, retry, autoRefresh, delay]);

  useEffect(() => {
    let active = true;
    let timer: number;
    let failures = 0;
    async function poll() {
      try {
        const q = await api.getSummary(ticker);
        if (!active) return;
        setPrice((p) =>
          p?.symbol === ticker && p.feed_source === q.feed_source && (p.quoted_at || 0) > (q.quoted_at || 0)
            ? p
            : q,
        );
        failures = 0;
        setError(false);
        setNow(Date.now());
      } catch {
        if (active) {
          failures++;
          setError(true);
        }
      } finally {
        if (active && autoRefresh)
          timer = window.setTimeout(poll, Math.min(120000, delay * 2 ** Math.min(5, failures)));
      }
    }
    // Pausing keeps the displayed snapshot. A symbol change still needs its first quote.
    if (autoRefresh || price?.symbol !== ticker) poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ticker, autoRefresh, retry, delay]);
  const [tick, receive] = useState<{ symbol: string; last: number; trade: number; time: number } | null>(
    null,
  );
  const eligible =
    stream &&
    autoRefresh &&
    session.status === 'open' &&
    price?.symbol === ticker &&
    price.feed_source === 'Upstox';
  useEffect(() => {
    receive(null);
    if (!eligible || !window.EventSource) return;
    const events = new EventSource('/api/stream?symbol=' + encodeURIComponent(ticker));
    events.onmessage = (e) => {
      try {
        const t = JSON.parse(e.data);
        if (
          [t.last, t.trade, t.time].every((x: number) => Number.isFinite(x) && x > 0) &&
          t.last >= 0.01 &&
          t.trade <= t.time + 1500 &&
          Date.now() - t.time < 15000 &&
          t.time < Date.now() + 1500
        ) {
          receive((prev) => (prev && prev.time >= t.time ? prev : { ...t, symbol: ticker }));
          setNow(Date.now());
        }
      } catch {}
    };
    events.onerror = () => receive(null);
    return () => events.close();
  }, [eligible, ticker]);
  const snapshot = price?.symbol === ticker ? { ...price, market_status: session.status } : null;
  const streaming = !!(
    eligible &&
    tick &&
    snapshot &&
    tick.symbol === ticker &&
    tick.time >= (snapshot.quoted_at || 0) &&
    tick.trade >= (snapshot.traded_at || 0) &&
    now - tick.time < 15000 &&
    !error
  );
  const summary =
    streaming && tick && snapshot
      ? {
          ...snapshot,
          ...quoteNumbers(tick.last, snapshot.previous_close),
          traded_at: tick.trade,
          quoted_at: tick.time,
        }
      : snapshot;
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
    session,
    delay,
    visibleTab,
    streaming,
    now,
    reload: () => setRetry((n) => n + 1),
  };
}
