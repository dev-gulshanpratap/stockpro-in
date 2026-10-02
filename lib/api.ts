import type { SearchResult, StockSummary, HistoryResponse, IndicatorResponse, PredictionResponse, SentimentResponse, BacktestResult } from './types';

const BASE = '';

async function fetchAPI<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, { ...opts, headers: { 'Content-Type': 'application/json', ...opts?.headers } });
  if (!res.ok) throw new Error(`API Error: ${res.status}`);
  return res.json();
}

export const api = {
  searchStocks: (q: string) => fetchAPI<SearchResult[]>(`/api/stocks/search?q=${encodeURIComponent(q)}`),
  getSummary: (ticker: string) => fetchAPI<StockSummary>(`/api/stocks/${ticker}/summary`),
  getHistory: (ticker: string, period = '1y', interval = '1d') => fetchAPI<HistoryResponse>(`/api/stocks/${ticker}/history?period=${period}&interval=${interval}`),
  getIndicators: (ticker: string, period = '1y', interval = '1d') => fetchAPI<IndicatorResponse>(`/api/stocks/${ticker}/indicators?period=${period}&interval=${interval}`),
  getPrediction: (ticker: string) => fetchAPI<PredictionResponse>(`/api/predictions/${ticker}`, { method: 'POST' }),
  getSentiment: (ticker: string) => fetchAPI<SentimentResponse>(`/api/sentiment/${ticker}`),
  runBacktest: (ticker: string) => fetchAPI<BacktestResult>(`/api/backtest/${ticker}`, { method: 'POST', body: '{}' }),
};
