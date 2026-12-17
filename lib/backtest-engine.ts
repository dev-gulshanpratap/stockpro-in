import type { OHLCVBar, IndicatorData, BacktestResult } from './types';
import { positive, round } from './quote';

export function performance(equity: number[]) {
  if (equity.length < 2 || equity.some((x) => !positive(x))) throw Error('Invalid equity curve');
  let peak = equity[0],
    drawdown = 0,
    mean = 0,
    sumSq = 0;
  for (let i = 1; i < equity.length; i++) {
    peak = Math.max(peak, equity[i]);
    drawdown = Math.max(drawdown, 1 - equity[i] / peak);
    const r = equity[i] / equity[i - 1] - 1;
    const delta = r - mean;
    mean += delta / i;
    sumSq += delta * (r - mean);
  }
  const sd = equity.length > 2 ? Math.sqrt(sumSq / (equity.length - 2)) : 0;
  return {
    max_drawdown_pct: round(drawdown * 100),
    sharpe_ratio: sd > 1e-12 ? round((mean * Math.sqrt(252)) / sd) : null,
  };
}

// MACD crosses are known at close. Fills use the following bar's open.
// costBps is a user-selected combined fee/slippage assumption per side.
export function runBacktestStrategy(
  symbol: string,
  bars: OHLCVBar[],
  indicators: IndicatorData[],
  initialCapital = 100000,
  costBps = 0,
): BacktestResult {
  if (
    bars.length < 35 ||
    bars.length !== indicators.length ||
    !positive(initialCapital) ||
    !Number.isFinite(costBps) ||
    costBps < 0 ||
    costBps > 500
  )
    throw Error('Invalid simulation inputs');
  const costs = costBps / 10000;
  const trades: BacktestResult['trades'] = [];
  const curve: number[] = [];
  let qty = 0,
    cash = initialCapital,
    invested = 0;
  const exit = (price: number, date: string) => {
    const proceeds = price * qty * (1 - costs);
    trades.push({ date, type: 'SELL', price, shares: qty, profit: round(proceeds - invested) });
    cash += proceeds;
    qty = 0;
    invested = 0;
  };
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (
      !positive(b.open) ||
      !positive(b.close) ||
      !Number.isFinite(Date.parse(b.date)) ||
      b.date !== indicators[i].date ||
      (i > 0 && Date.parse(b.date) <= Date.parse(bars[i - 1].date))
    )
      throw Error('Invalid daily bar');
    const prev = indicators[i - 2],
      curr = indicators[i - 1];
    if (prev?.macd != null && prev.macd_signal != null && curr?.macd != null && curr.macd_signal != null) {
      if (!qty && prev.macd <= prev.macd_signal && curr.macd > curr.macd_signal) {
        qty = Math.floor(cash / (b.open * (1 + costs)));
        if (qty) {
          invested = b.open * qty * (1 + costs);
          cash -= invested;
          trades.push({ date: b.date, type: 'BUY', price: b.open, shares: qty });
        }
      } else if (qty && prev.macd >= prev.macd_signal && curr.macd < curr.macd_signal) exit(b.open, b.date);
    }
    if (i === bars.length - 1 && qty) exit(b.close, b.date);
    curve.push(cash + qty * b.close);
  }
  const exits = trades.filter((t) => t.type === 'SELL');
  const start = bars[0],
    last = bars[bars.length - 1];
  return {
    symbol,
    trades,
    total_trades: exits.length,
    winning_trades: exits.filter((t) => t.profit! > 0).length,
    losing_trades: exits.filter((t) => t.profit! < 0).length,
    ...performance(curve),
    strategy_return_pct: round((cash / initialCapital - 1) * 100),
    buyhold_return_pct: round(((last.close * (1 - costs)) / (start.close * (1 + costs)) - 1) * 100),
    cost_bps: costBps,
    equity: bars.map((b, i) => ({ date: b.date, value: round(curve[i]) })),
  };
}
