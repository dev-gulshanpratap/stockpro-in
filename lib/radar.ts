import type { StockSummary } from './types';

export function rankings(quotes: StockSummary[]) {
  const rows = quotes
    .filter((q) => q.current_price > 0 && Number.isFinite(q.day_change_pct) && !q.stale)
    .map((q) => ({
      symbol: q.symbol,
      name: q.name,
      price: q.current_price,
      change: q.day_change,
      change_pct: q.day_change_pct,
      high52: q.week_52_high,
      volume: q.volume,
    }));
  return {
    gainers: rows
      .filter((s) => s.change_pct > 0)
      .sort((a, b) => b.change_pct - a.change_pct)
      .slice(0, 6),
    losers: rows
      .filter((s) => s.change_pct < 0)
      .sort((a, b) => a.change_pct - b.change_pct)
      .slice(0, 6),
    breakouts: rows
      .filter((s) => s.high52 > 0 && s.price >= s.high52 * 0.97)
      .sort((a, b) => b.price / b.high52 - a.price / a.high52)
      .slice(0, 6),
    volumeShockers: rows
      .filter((s) => s.volume > 0)
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 6),
  };
}

export const universe = [
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Banking', marketCapRank: 5 },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank', sector: 'Banking', marketCapRank: 5 },
  { symbol: 'SBIN.NS', name: 'State Bank of India', sector: 'Banking', marketCapRank: 4 },
  { symbol: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank', sector: 'Banking', marketCapRank: 3 },
  { symbol: 'AXISBANK.NS', name: 'Axis Bank', sector: 'Banking', marketCapRank: 3 },
  { symbol: 'BAJFINANCE.NS', name: 'Bajaj Finance', sector: 'Banking', marketCapRank: 4 },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', sector: 'IT', marketCapRank: 5 },
  { symbol: 'INFY.NS', name: 'Infosys', sector: 'IT', marketCapRank: 5 },
  { symbol: 'HCLTECH.NS', name: 'HCL Technologies', sector: 'IT', marketCapRank: 3 },
  { symbol: 'WIPRO.NS', name: 'Wipro', sector: 'IT', marketCapRank: 2 },
  { symbol: 'TECHM.NS', name: 'Tech Mahindra', sector: 'IT', marketCapRank: 2 },
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Energy', marketCapRank: 5 },
  { symbol: 'ONGC.NS', name: 'ONGC', sector: 'Energy', marketCapRank: 3 },
  { symbol: 'NTPC.NS', name: 'NTPC', sector: 'Energy', marketCapRank: 3 },
  { symbol: 'POWERGRID.NS', name: 'Power Grid Corp', sector: 'Energy', marketCapRank: 3 },
  { symbol: 'COALINDIA.NS', name: 'Coal India', sector: 'Energy', marketCapRank: 2 },
  { symbol: 'TMPV.NS', name: 'Tata Motors Passenger Vehicles', sector: 'Auto', marketCapRank: 4 },
  { symbol: 'MARUTI.NS', name: 'Maruti Suzuki', sector: 'Auto', marketCapRank: 4 },
  { symbol: 'M&M.NS', name: 'Mahindra & Mahindra', sector: 'Auto', marketCapRank: 4 },
  { symbol: 'BAJAJ-AUTO.NS', name: 'Bajaj Auto', sector: 'Auto', marketCapRank: 3 },
  { symbol: 'HEROMOTOCO.NS', name: 'Hero MotoCorp', sector: 'Auto', marketCapRank: 2 },
  { symbol: 'ITC.NS', name: 'ITC Ltd', sector: 'FMCG', marketCapRank: 4 },
  { symbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever', sector: 'FMCG', marketCapRank: 4 },
  { symbol: 'NESTLEIND.NS', name: 'Nestle India', sector: 'FMCG', marketCapRank: 3 },
  { symbol: 'BRITANNIA.NS', name: 'Britannia Industries', sector: 'FMCG', marketCapRank: 2 },
  { symbol: 'TITAN.NS', name: 'Titan Company', sector: 'FMCG', marketCapRank: 3 },
  { symbol: 'SUNPHARMA.NS', name: 'Sun Pharma', sector: 'Pharma', marketCapRank: 4 },
  { symbol: 'CIPLA.NS', name: 'Cipla', sector: 'Pharma', marketCapRank: 3 },
  { symbol: 'DRREDDY.NS', name: 'Dr Reddy’s Labs', sector: 'Pharma', marketCapRank: 3 },
  { symbol: 'APOLLOHOSP.NS', name: 'Apollo Hospitals', sector: 'Pharma', marketCapRank: 2 },
  { symbol: 'TATASTEEL.NS', name: 'Tata Steel', sector: 'Metals', marketCapRank: 3 },
  { symbol: 'JSWSTEEL.NS', name: 'JSW Steel', sector: 'Metals', marketCapRank: 3 },
  { symbol: 'HINDALCO.NS', name: 'Hindalco Industries', sector: 'Metals', marketCapRank: 2 },
  { symbol: 'LT.NS', name: 'Larsen & Toubro', sector: 'Metals', marketCapRank: 4 },
  { symbol: 'ADANIENT.NS', name: 'Adani Enterprises', sector: 'Metals', marketCapRank: 3 },
];
