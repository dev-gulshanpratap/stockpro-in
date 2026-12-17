import type { OHLCVBar, IndicatorData, IndicatorResponse } from './types';

export function calculateIndicators(
  ticker: string,
  period: string,
  interval: string,
  bars: OHLCVBar[],
): IndicatorResponse {
  if (!bars || bars.length === 0) {
    return { symbol: ticker, period, interval, data: [] };
  }

  const n = bars.length;
  const closes = bars.map((b) => b.close);
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const volumes = bars.map((b) => b.volume);

  // 1. SMA helper
  function calcSMA(periodLen: number): (number | null)[] {
    const res: (number | null)[] = new Array(n).fill(null);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += closes[i];
      if (i >= periodLen - 1) {
        if (i >= periodLen) sum -= closes[i - periodLen];
        res[i] = round(sum / periodLen);
      }
    }
    return res;
  }

  // 2. EMA helper
  function calcEMA(periodLen: number): (number | null)[] {
    const res: (number | null)[] = new Array(n).fill(null);
    const k = 2 / (periodLen + 1);
    let prevEMA: number | null = null;

    for (let i = 0; i < n; i++) {
      if (i < periodLen - 1) continue;
      if (i === periodLen - 1) {
        let sum = 0;
        for (let j = 0; j < periodLen; j++) sum += closes[j];
        prevEMA = sum / periodLen;
        res[i] = round(prevEMA);
      } else if (prevEMA !== null) {
        prevEMA = closes[i] * k + prevEMA * (1 - k);
        res[i] = round(prevEMA);
      }
    }
    return res;
  }

  // 3. RSI(14)
  function calcRSI(periodLen = 14): (number | null)[] {
    const res: (number | null)[] = new Array(n).fill(null);
    if (n <= periodLen) return res;

    let avgGain = 0;
    let avgLoss = 0;

    for (let i = 1; i <= periodLen; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff > 0) avgGain += diff;
      else avgLoss += Math.abs(diff);
    }

    avgGain /= periodLen;
    avgLoss /= periodLen;

    res[periodLen] =
      avgLoss === 0 ? (avgGain === 0 ? 50 : 100) : round(100 - 100 / (1 + avgGain / avgLoss));

    for (let i = periodLen + 1; i < n; i++) {
      const diff = closes[i] - closes[i - 1];
      const gain = diff > 0 ? diff : 0;
      const loss = diff < 0 ? Math.abs(diff) : 0;

      avgGain = (avgGain * (periodLen - 1) + gain) / periodLen;
      avgLoss = (avgLoss * (periodLen - 1) + loss) / periodLen;

      if (avgLoss === 0) {
        res[i] = avgGain === 0 ? 50 : 100;
      } else {
        const rs = avgGain / avgLoss;
        res[i] = round(100 - 100 / (1 + rs));
      }
    }
    return res;
  }

  // 4. MACD(12, 26, 9)
  const ema12 = calcEMA(12);
  const ema26 = calcEMA(26);
  const macdLine: (number | null)[] = new Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    if (ema12[i] !== null && ema26[i] !== null) {
      macdLine[i] = round(ema12[i]! - ema26[i]!);
    }
  }

  // Signal line = 9 EMA of MACD
  const macdSignal: (number | null)[] = new Array(n).fill(null);
  const macdHist: (number | null)[] = new Array(n).fill(null);
  const validMacdIndices = macdLine.map((v, i) => (v !== null ? i : -1)).filter((i) => i !== -1);

  if (validMacdIndices.length >= 9) {
    const k = 2 / (9 + 1);
    let prevSig: number | null = null;

    for (let idx = 0; idx < validMacdIndices.length; idx++) {
      const i = validMacdIndices[idx];
      if (idx < 8) continue;
      if (idx === 8) {
        let sum = 0;
        for (let j = 0; j < 9; j++) sum += macdLine[validMacdIndices[j]]!;
        prevSig = sum / 9;
        macdSignal[i] = round(prevSig);
        macdHist[i] = round(macdLine[i]! - prevSig);
      } else if (prevSig !== null) {
        prevSig = macdLine[i]! * k + prevSig * (1 - k);
        macdSignal[i] = round(prevSig);
        macdHist[i] = round(macdLine[i]! - prevSig);
      }
    }
  }

  // 5. Bollinger Bands (20, 2)
  const bbUpper: (number | null)[] = new Array(n).fill(null);
  const bbMiddle: (number | null)[] = new Array(n).fill(null);
  const bbLower: (number | null)[] = new Array(n).fill(null);

  for (let i = 19; i < n; i++) {
    let sum = 0;
    for (let j = i - 19; j <= i; j++) sum += closes[j];
    const mean = sum / 20;

    let varSum = 0;
    for (let j = i - 19; j <= i; j++) varSum += Math.pow(closes[j] - mean, 2);
    const std = Math.sqrt(varSum / 20);

    bbMiddle[i] = round(mean);
    bbUpper[i] = round(mean + 2 * std);
    bbLower[i] = round(mean - 2 * std);
  }

  // 6. VWAP
  const vwap: (number | null)[] = new Array(n).fill(null);
  let cumVolPrice = 0;
  let cumVol = 0;

  for (let i = 0; i < n; i++) {
    if (
      interval !== '1d' &&
      i > 0 &&
      Math.floor((Date.parse(bars[i].date) + 19800000) / 86400000) !==
        Math.floor((Date.parse(bars[i - 1].date) + 19800000) / 86400000)
    ) {
      cumVolPrice = 0;
      cumVol = 0;
    }
    const typical = (highs[i] + lows[i] + closes[i]) / 3;
    cumVolPrice += typical * volumes[i];
    cumVol += volumes[i];
    vwap[i] = cumVol > 0 ? round(cumVolPrice / cumVol) : null;
  }

  // 7. Supertrend (10, 3)
  const supertrend: (number | null)[] = new Array(n).fill(null);
  const supertrendDir: (number | null)[] = new Array(n).fill(null);

  // ATR 10
  const atr10: number[] = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1]),
    );
    if (i < 10) {
      atr10[i] = tr;
    } else {
      let sum = 0;
      for (let j = i - 9; j <= i; j++) {
        const curTR = Math.max(
          highs[j] - lows[j],
          Math.abs(highs[j] - closes[j - 1]),
          Math.abs(lows[j] - closes[j - 1]),
        );
        sum += curTR;
      }
      atr10[i] = sum / 10;
    }
  }

  let prevUpper = 0;
  let prevLower = 0;
  let prevDir = 1;

  for (let i = 10; i < n; i++) {
    const hl2 = (highs[i] + lows[i]) / 2;
    const basicUpper = hl2 + 3 * atr10[i];
    const basicLower = hl2 - 3 * atr10[i];

    let finalUpper = basicUpper;
    let finalLower = basicLower;

    if (i > 10) {
      finalUpper = basicUpper < prevUpper || closes[i - 1] > prevUpper ? basicUpper : prevUpper;
      finalLower = basicLower > prevLower || closes[i - 1] < prevLower ? basicLower : prevLower;
    }

    let dir = prevDir;
    if (prevDir === 1 && closes[i] < finalLower) {
      dir = -1;
    } else if (prevDir === -1 && closes[i] > finalUpper) {
      dir = 1;
    }

    supertrend[i] = round(dir === 1 ? finalLower : finalUpper);
    supertrendDir[i] = dir;

    prevUpper = finalUpper;
    prevLower = finalLower;
    prevDir = dir;
  }

  const sma20 = calcSMA(20);
  const sma50 = calcSMA(50);
  const ema9 = calcEMA(9);
  const ema21 = calcEMA(21);
  const rsi = calcRSI(14);

  const data: IndicatorData[] = [];
  for (let i = 0; i < n; i++) {
    data.push({
      date: bars[i].date,
      sma_20: sma20[i],
      sma_50: sma50[i],
      ema_9: ema9[i],
      ema_21: ema21[i],
      rsi: rsi[i],
      macd: macdLine[i],
      macd_signal: macdSignal[i],
      macd_histogram: macdHist[i],
      bb_upper: bbUpper[i],
      bb_middle: bbMiddle[i],
      bb_lower: bbLower[i],
      vwap: vwap[i],
      supertrend: supertrend[i],
      supertrend_direction: supertrendDir[i],
    });
  }

  return {
    symbol: ticker,
    period,
    interval,
    data,
  };
}

const round = (val: number) => Math.round(val * 100) / 100;
