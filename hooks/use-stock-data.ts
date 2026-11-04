import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import type { StockSummary, HistoryResponse, IndicatorResponse } from '@/lib/types';

export function useStockData(ticker: string, period: string, interval: string, autoRefresh = false) {
  const [summary, setSummary] = useState<StockSummary | null>(null);
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [indicators, setIndicators] = useState<IndicatorResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        // Fast-path: 1 single network call via /bundle endpoint
        try {
          const bundle = await api.getStockBundle(ticker, period, interval);
          if (mounted) {
            setSummary(bundle.summary);
            setHistory(bundle.history);
            setIndicators(bundle.indicators);
            setLoading(false);
            return;
          }
        } catch (bundleErr) {
          console.warn('Bundle fetch failed, falling back to individual calls:', bundleErr);
        }

        // Fallback: Parallel individual endpoints
        const [sumRes, histRes, indRes] = await Promise.all([
          api.getSummary(ticker),
          api.getHistory(ticker, period, interval),
          api.getIndicators(ticker, period, interval)
        ]);

        if (mounted) {
          setSummary(sumRes);
          setHistory(histRes);
          setIndicators(indRes);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, [ticker, period, interval]);

  // Real-time sub-second polling for live stock price when autoRefresh is active
  useEffect(() => {
    if (!autoRefresh) return;
    let mounted = true;

    const timer = window.setInterval(async () => {
      try {
        const freshSummary = await api.getSummary(ticker);
        if (mounted && freshSummary) {
          setSummary(prev => {
            if (!prev) return freshSummary;
            if (
              prev.current_price !== freshSummary.current_price ||
              prev.day_change !== freshSummary.day_change ||
              prev.volume !== freshSummary.volume
            ) {
              return freshSummary;
            }
            return prev;
          });
        }
      } catch (e) {
        // Silently ignore background polling errors
      }
    }, 2000);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [ticker, autoRefresh]);

  return { summary, history, indicators, loading, error, setSummary };
}
