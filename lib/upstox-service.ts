import { createHash } from 'node:crypto';
import upstoxMap from './upstox-map.json';
import { INDIAN_STOCKS } from './stocks-db';
import { fromUpstox } from './quote';
import { normalizeTicker, getMarketStatus, getStockSummary } from './yahoo-service';
import type { StockSummary } from './types';

const keys: Record<string, string> = upstoxMap;
const names = new Map(INDIAN_STOCKS.map((s) => [s.symbol, s.name]));
const cache = new Map<string, { quote: StockSummary; at: number }>();

export function getInstrumentKey(ticker: string) {
  const symbol = normalizeTicker(ticker);
  const key = keys[symbol];
  if (!key || typeof key !== 'string' || (symbol.endsWith('.BO') && !key.startsWith('BSE_'))) return null;
  return key;
}

// Deny the exposed legacy credential even if an existing deployment still has it set.
// Rotating the credential with the provider remains necessary.
const retiredDigest = '1d858b26adb5d80a5f3ff89ca77e2f56652b87919e039850bc69fcba9989357a';
export function usableCredential(value: string | undefined, blocked = retiredDigest) {
  const token = value?.trim();
  if (!token || createHash('sha256').update(token).digest('hex') === blocked) return null;
  return token;
}

export async function upstoxData(path: string, params: Record<string, string> = {}) {
  const token = usableCredential(process.env.UPSTOX_ACCESS_TOKEN);
  if (!token) return null;
  try {
    const res = await fetch(
      'https://api.upstox.com/' +
        path +
        (Object.keys(params).length ? '?' + new URLSearchParams(params) : ''),
      {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
        redirect: 'error',
      },
    );
    if (!res.ok) return null;
    const payload = await res.json();
    return payload.status === 'success' ? payload.data : null;
  } catch {
    return null;
  }
}

// Cache by exchange instrument, never by company name. A single call covers the radar.
export async function marketBatch(symbols: string[]) {
  const fresh = new Map<string, StockSummary>();
  const need = new Map<string, string>();
  for (const raw of symbols) {
    const symbol = normalizeTicker(raw);
    const key = getInstrumentKey(symbol);
    if (!key) continue;
    const hit = cache.get(key);
    if (
      hit &&
      hit.quote.symbol === symbol &&
      Date.now() - hit.at < (getMarketStatus() === 'closed' ? 30000 : 2000) &&
      hit.quote.market_status === getMarketStatus()
    )
      fresh.set(symbol, hit.quote);
    else need.set(key, symbol);
  }
  if (need.size) {
    const rows = await upstoxData('v3/market-quote/quotes', {
      instrument_key: Array.from(need.keys()).join(','),
    });
    for (const row of Object.values(rows ?? {}) as any[]) {
      const symbol = need.get(row?.instrument_token);
      if (!symbol) continue;
      const quote = fromUpstox(row, symbol, names.get(symbol) || row.symbol || symbol, getMarketStatus());
      if (quote) {
        if (cache.size > 500) cache.delete(cache.keys().next().value!);
        fresh.set(symbol, quote);
        cache.set(row.instrument_token, { quote, at: Date.now() });
      }
    }
  }
  return fresh;
}

export async function marketSummary(ticker: string) {
  const symbol = normalizeTicker(ticker);
  const quotes = await marketBatch([symbol]);
  return quotes.get(symbol) ?? getStockSummary(symbol);
}
