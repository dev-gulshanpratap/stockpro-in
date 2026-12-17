import type { OHLCVBar } from './types';
export function candleStudy(bars: OHLCVBar[]) {
  if (bars.length < 3) return null;
  const last = bars.at(-1)!,
    prev = bars.at(-2)!,
    prior = bars.slice(-21, -1);
  const support = Math.min(...prior.map((b) => b.low)),
    resistance = Math.max(...prior.map((b) => b.high));
  let pattern = 'No distinct pattern';
  if (last.close > resistance) pattern = 'Above prior range';
  else if (last.close < support) pattern = 'Below prior range';
  else if (last.high > last.low && Math.abs(last.close - last.open) <= (last.high - last.low) * 0.1)
    pattern = 'Doji';
  else if (
    last.close > last.open &&
    prev.close < prev.open &&
    last.close >= prev.open &&
    last.open <= prev.close
  )
    pattern = 'Bullish engulfing';
  else if (
    last.close < last.open &&
    prev.close > prev.open &&
    last.close <= prev.open &&
    last.open >= prev.close
  )
    pattern = 'Bearish engulfing';
  else if (last.high < prev.high && last.low > prev.low) pattern = 'Inside bar';
  return { support, resistance, count: prior.length, pattern };
}
