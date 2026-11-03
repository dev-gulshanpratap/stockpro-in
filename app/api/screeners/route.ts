import { NextResponse } from 'next/server';
import { INDIAN_STOCKS } from '@/lib/stocks-db';
import { getStockSummary } from '@/lib/yahoo-service';

// Top liquid popular stocks to scan for screeners
const SCREENER_CANDIDATES = [
  'RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS',
  'SBIN.NS', 'BHARTIARTL.NS', 'ITC.NS', 'TATAMOTORS.NS', 'HAL.NS',
  'BEL.NS', 'SUZLON.NS', 'IRFC.NS', 'ZOMATO.NS', 'PAYTM.NS',
  'RVNL.NS', 'JIOFIN.NS', 'TATASTEEL.NS', 'COALINDIA.NS', 'NTPC.NS',
  'POWERGRID.NS', 'ONGC.NS', 'ADANIENT.NS', 'ADANIPORTS.NS', 'BAJFINANCE.NS',
  'TITAN.NS', 'MARUTI.NS', 'SUNPHARMA.NS', 'VEDL.NS', 'BHEL.NS'
];

interface ScreenerCache {
  data: any;
  timestamp: number;
}
let screenerCache: ScreenerCache = { data: null, timestamp: 0 };

export async function GET() {
  const now = Date.now();
  // Cache for 60 seconds
  if (screenerCache.data && now - screenerCache.timestamp < 60000) {
    return NextResponse.json(screenerCache.data);
  }

  // Fetch summaries in parallel (batches of 10 to avoid rate limits)
  const summaries: any[] = [];
  const batchSize = 10;
  for (let i = 0; i < SCREENER_CANDIDATES.length; i += batchSize) {
    const batch = SCREENER_CANDIDATES.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(sym => getStockSummary(sym).catch(() => null))
    );
    summaries.push(...batchResults.filter(Boolean));
  }

  // 1. Top Gainers (highest positive day_change_pct)
  const gainers = [...summaries]
    .filter(s => s.day_change_pct > 0)
    .sort((a, b) => b.day_change_pct - a.day_change_pct)
    .slice(0, 6)
    .map(s => ({
      symbol: s.symbol,
      name: s.name,
      price: s.current_price,
      change: s.day_change,
      change_pct: s.day_change_pct,
    }));

  // 2. Top Losers (lowest negative day_change_pct)
  const losers = [...summaries]
    .filter(s => s.day_change_pct < 0)
    .sort((a, b) => a.day_change_pct - b.day_change_pct)
    .slice(0, 6)
    .map(s => ({
      symbol: s.symbol,
      name: s.name,
      price: s.current_price,
      change: s.day_change,
      change_pct: s.day_change_pct,
    }));

  // 3. 52-Week High Breakouts (within 3% of 52W high)
  const breakouts = [...summaries]
    .filter(s => s.week_52_high > 0 && s.current_price >= s.week_52_high * 0.97)
    .sort((a, b) => (b.current_price / b.week_52_high) - (a.current_price / a.week_52_high))
    .slice(0, 6)
    .map(s => ({
      symbol: s.symbol,
      name: s.name,
      price: s.current_price,
      high52: s.week_52_high,
      distance_pct: Math.round(((s.week_52_high - s.current_price) / s.week_52_high) * 1000) / 10,
    }));

  // 4. Volume Shockers (high trading volume)
  const volumeShockers = [...summaries]
    .filter(s => s.volume > 0)
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 6)
    .map(s => ({
      symbol: s.symbol,
      name: s.name,
      price: s.current_price,
      change_pct: s.day_change_pct,
      volume: s.volume,
    }));

  const payload = {
    gainers,
    losers,
    breakouts: breakouts.length > 0 ? breakouts : gainers.slice(0, 4),
    volumeShockers,
    updated_at: new Date().toISOString(),
  };

  screenerCache = { data: payload, timestamp: now };
  return NextResponse.json(payload);
}
