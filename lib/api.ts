import type {
  SearchResult,
  StockSummary,
  HistoryResponse,
  IndicatorResponse,
  StockBundleResponse,
  PredictionResponse,
  SentimentResponse,
  BacktestResult,
} from './types';

const BASE = '';

// High-speed client-side in-memory cache & promise deduplication
interface CacheEntry<T> {
  data: T;
  expires: number;
}

const clientCache = new Map<string, CacheEntry<any>>();
const inFlightRequests = new Map<string, Promise<any>>();

interface FetchOptions extends RequestInit {
  ttlMs?: number; // Time to live in ms (0 = do not cache)
}

async function fetchAPI<T>(url: string, opts?: FetchOptions): Promise<T> {
  const method = opts?.method?.toUpperCase() || 'GET';
  const ttlMs = opts?.ttlMs ?? (method === 'GET' ? 45000 : 0); // Default 45s cache for GET requests

  // 1. Check in-memory cache if GET
  if (method === 'GET' && ttlMs > 0) {
    const cached = clientCache.get(url);
    if (cached && Date.now() < cached.expires) {
      return cached.data as T;
    }
  }

  // 2. Promise deduplication: If already in flight, return the existing promise
  if (method === 'GET' && inFlightRequests.has(url)) {
    return inFlightRequests.get(url) as Promise<T>;
  }

  const requestPromise = (async () => {
    try {
      const res = await fetch(`${BASE}${url}`, {
        ...opts,
        signal: opts?.signal ?? AbortSignal.timeout(18000),
        headers: { 'Content-Type': 'application/json', ...opts?.headers },
      });
      if (!res.ok) throw new Error(`API Error: ${res.status}`);
      const data = await res.json();

      // Store in client cache
      if (method === 'GET' && ttlMs > 0) {
        if (clientCache.size >= 100) clientCache.delete(clientCache.keys().next().value!);
        clientCache.set(url, {
          data,
          expires: Date.now() + ttlMs,
        });
      }

      return data as T;
    } finally {
      inFlightRequests.delete(url);
    }
  })();

  if (method === 'GET') {
    inFlightRequests.set(url, requestPromise);
  }

  return requestPromise;
}

export const api = {
  // Ultra-fast single-call bundle endpoint (Summary + History + Indicators)
  getStockBundle: (ticker: string, period = '1y', interval = '1d') =>
    fetchAPI<StockBundleResponse>(
      `/api/stocks/${encodeURIComponent(ticker)}/bundle?only=chart&period=${period}&interval=${interval}`,
      { ttlMs: 0, cache: 'no-store' },
    ),

  searchStocks: (q: string) =>
    fetchAPI<SearchResult[]>(`/api/stocks/search?q=${encodeURIComponent(q)}`, { ttlMs: 300000 }),

  getSummary: (ticker: string) =>
    fetchAPI<StockSummary>(`/api/stocks/${encodeURIComponent(ticker)}/summary`, {
      ttlMs: 0,
      cache: 'no-store',
    }),

  getHistory: (ticker: string, period = '1y', interval = '1d') =>
    fetchAPI<HistoryResponse>(
      `/api/stocks/${encodeURIComponent(ticker)}/history?period=${period}&interval=${interval}`,
      { ttlMs: 60000 },
    ),

  getIndicators: (ticker: string, period = '1y', interval = '1d') =>
    fetchAPI<IndicatorResponse>(
      `/api/stocks/${encodeURIComponent(ticker)}/indicators?period=${period}&interval=${interval}`,
      { ttlMs: 60000 },
    ),

  getIndices: () => fetchAPI<any[]>(`/api/indices`, { ttlMs: 2000 }),

  getPrediction: (ticker: string, horizonMinutes = 120) =>
    fetchAPI<PredictionResponse>(
      `/api/predictions/${encodeURIComponent(ticker)}?horizon_minutes=${horizonMinutes}`,
      { method: 'POST', ttlMs: 120000 },
    ),

  getSentiment: (ticker: string) =>
    fetchAPI<SentimentResponse>(`/api/sentiment/${encodeURIComponent(ticker)}`, { ttlMs: 300000 }),

  runBacktest: (ticker: string, cost = 0) =>
    fetchAPI<BacktestResult>(`/api/backtest/${encodeURIComponent(ticker)}?cost_bps=${cost}`, {
      method: 'POST',
      body: '{}',
      ttlMs: 0,
    }),

  getSectors: () => fetchAPI<string[]>(`/api/sectors`, { ttlMs: 600000 }),

  getSectorStocks: (sector: string) =>
    fetchAPI<SearchResult[]>(`/api/sectors/${encodeURIComponent(sector)}`, { ttlMs: 600000 }),

  getStockCount: () => fetchAPI<{ total: number; sectors: number }>(`/api/stocks/count`, { ttlMs: 600000 }),
};
