import type { PredictionResponse, StockSummary } from './types';
import { feedState, positive, round } from './quote';

export interface Trade {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  quantity: number;
  stopLoss: number;
  target1: number;
  target2: number;
  openedAt: string;
  status: 'OPEN' | 'CLOSED';
  closedAt?: string;
  exitPrice?: number;
  pnl?: number;
}
export type Portfolio = { balance: number; trades: Trade[] };
export const emptyPortfolio = (): Portfolio => ({ balance: 100000, trades: [] });
const key = 'stockprophet_paper_v2';

export function readPortfolio(): Portfolio {
  const saved = localStorage.getItem(key);
  const data: Portfolio =
    saved === null
      ? {
          balance: Number(localStorage.getItem('stockprophet_paper_balance') ?? 100000),
          trades: JSON.parse(localStorage.getItem('stockprophet_paper_trades') ?? '[]'),
        }
      : JSON.parse(saved);
  if (
    !Number.isFinite(data.balance) ||
    !Array.isArray(data.trades) ||
    data.trades.some(
      (t) =>
        !t ||
        typeof t.id !== 'string' ||
        typeof t.symbol !== 'string' ||
        !positive(t.quantity) ||
        !Number.isInteger(t.quantity) ||
        !positive(t.entryPrice) ||
        !['BUY', 'SELL'].includes(t.type) ||
        !['OPEN', 'CLOSED'].includes(t.status),
    )
  )
    throw Error('Invalid portfolio');
  return data;
}

export async function updatePortfolio(change: (book: Portfolio) => Portfolio) {
  const save = () => {
    const next = change(readPortfolio());
    localStorage.setItem(key, JSON.stringify(next));
    return next;
  };
  return navigator.locks ? navigator.locks.request(key, save) : save();
}

export function sizeForPaper(
  budget: number,
  cash: number,
  price: number,
  stop: number,
  target: number,
  side: string,
) {
  const invalid = (reason: string) => ({ reason, qty: 0, amount: 0, plannedRisk: 0, ratio: 0 });
  if (
    ![budget, cash, price, stop, target].every(
      (n) => positive(n) && Number.isSafeInteger(Math.round(n * 100)),
    )
  )
    return invalid('Check your budget and price levels.');
  const sign = side === 'BULLISH' ? 1 : side === 'BEARISH' ? -1 : 0;
  const available = Math.floor(round(Math.min(budget, cash)) * 100 + 0.000001);
  const px = Math.round(price * 100),
    loss = sign * (px - Math.round(stop * 100)),
    reward = sign * (Math.round(target * 100) - px);
  if (!sign || px < 1 || loss <= 0 || reward <= 0) return invalid('No valid setup at this price.');
  const qty = Math.min(Math.floor(available / px), Math.floor(available / 50 / loss));
  if (!qty)
    return invalid(
      available < px ? 'One share exceeds your available budget.' : 'One share exceeds the 2% risk budget.',
    );
  return {
    qty,
    amount: (qty * px) / 100,
    plannedRisk: (qty * loss) / 100,
    ratio: reward / loss,
    reason: '',
  };
}
export function expired(p: PredictionResponse, now: number) {
  const end = Date.parse(p.as_of) + p.horizon_minutes * 60000;
  return !Number.isFinite(end) || now >= end || now < Date.parse(p.as_of);
}
function requireQuote(q: StockSummary, status: string, now: number) {
  if (status !== 'Live' || feedState(q, true, false, now) !== 'Live' || !positive(q.current_price))
    throw Error('A fresh Upstox quote is required during market hours.');
}
export function enter(
  book: Portfolio,
  q: StockSummary,
  status: string,
  p: PredictionResponse,
  budget: number,
  now = Date.now(),
): Portfolio {
  requireQuote(q, status, now);
  const s = p.signal,
    id = p.symbol + '-' + p.as_of + '-' + p.horizon_minutes;
  if (
    p.symbol !== q.symbol ||
    p.history_only ||
    expired(p, now) ||
    !Number.isFinite(s.strength) ||
    s.strength < 85 ||
    !positive(s.stop_loss) ||
    !positive(s.target_1) ||
    !positive(s.target_2) ||
    !['BULLISH', 'BEARISH'].includes(s.direction)
  )
    throw Error('No active paper setup. Refresh the forecast.');
  if (book.trades.some((t) => t.id === id)) throw Error('This setup has already been recorded.');
  const sizing = sizeForPaper(budget, book.balance, q.current_price, s.stop_loss, s.target_1, s.direction);
  if (!sizing.qty || sizing.amount > book.balance) throw Error(sizing.reason || 'Insufficient cash');
  const trade: Trade = {
    id,
    symbol: q.symbol,
    type: s.direction === 'BULLISH' ? 'BUY' : 'SELL',
    entryPrice: q.current_price,
    quantity: sizing.qty,
    stopLoss: s.stop_loss,
    target1: s.target_1,
    target2: s.target_2,
    status: 'OPEN',
    openedAt: new Date(now).toISOString(),
  };
  return { balance: round(book.balance - sizing.amount), trades: [trade, ...book.trades] };
}
export function profit(t: Trade, price: number) {
  return round((price - t.entryPrice) * t.quantity * (t.type === 'BUY' ? 1 : -1));
}
export function closePosition(
  book: Portfolio,
  id: string,
  q: StockSummary,
  status: string,
  now = Date.now(),
): Portfolio {
  requireQuote(q, status, now);
  const t = book.trades.find((x) => x.id === id);
  if (!t || t.status !== 'OPEN' || t.symbol !== q.symbol) throw Error('Select the matching open position.');
  const pnl = profit(t, q.current_price);
  const closed: Trade = {
    ...t,
    pnl,
    status: 'CLOSED',
    closedAt: new Date(now).toISOString(),
    exitPrice: q.current_price,
  };
  return {
    balance: round(book.balance + t.entryPrice * t.quantity + pnl),
    trades: book.trades.map((x) => (x.id === id ? closed : x)),
  };
}
