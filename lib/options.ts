import { positive, round } from './quote';
function extras(o: any) {
  const g = o?.option_greeks,
    m = o?.market_data;
  const num = (v: any) => (Number.isFinite(v) ? Number(v) : null);
  return {
    ltp: num(m?.ltp),
    iv: num(g?.iv),
    gamma: num(g?.gamma),
    vega: num(g?.vega),
    theta: num(g?.theta),
    volume: num(m?.volume),
    change: num(m?.prev_oi) !== null && Number.isFinite(m?.oi) ? m.oi - m.prev_oi : null,
  };
}
export type ChainSummary = {
  symbol: string;
  expiry: string;
  asOf: number;
  spot: number;
  pcr: number | null;
  maxPain: number;
  putPeak: number;
  callPeak: number;
  rows: {
    strike: number;
    calls: number;
    puts: number;
    call: ReturnType<typeof extras>;
    put: ReturnType<typeof extras>;
    callDelta: number | null;
    putDelta: number | null;
  }[];
};

export function optionSummary(
  symbol: string,
  key: string,
  expiry: string,
  data: any[],
  now = Date.now(),
): ChainSummary | null {
  if (!Array.isArray(data)) return null;
  const rows: ChainSummary['rows'] = [];
  const strikes = new Set<number>();
  let spot = 0;
  for (const r of data) {
    if (r.expiry !== expiry || r.underlying_key !== key) continue;
    const strike = r.strike_price,
      calls = r.call_options?.market_data?.oi,
      puts = r.put_options?.market_data?.oi;
    if (!positive(strike) || strikes.has(strike) || ![calls, puts].every((x) => Number.isFinite(x) && x >= 0))
      return null;
    strikes.add(strike);
    if (positive(r.underlying_spot_price)) spot = r.underlying_spot_price;
    const cd = r.call_options?.option_greeks?.delta,
      pd = r.put_options?.option_greeks?.delta;
    rows.push({
      strike,
      calls,
      puts,
      call: extras(r.call_options),
      put: extras(r.put_options),
      callDelta: Number.isFinite(cd) ? cd : null,
      putDelta: Number.isFinite(pd) ? pd : null,
    });
  }
  if (!spot || rows.length < 2) return null;
  rows.sort((a, b) => a.strike - b.strike);
  const puts = rows.reduce((a, r) => a + r.puts, 0),
    calls = rows.reduce((a, r) => a + r.calls, 0);
  if (!puts || !calls) return null;
  // Total intrinsic value paid to option holders at each possible settlement.
  let min = Infinity,
    maxPain = 0;
  for (const { strike: x } of rows) {
    const payout = rows.reduce(
      (v, r) => v + Math.max(0, x - r.strike) * r.calls + Math.max(0, r.strike - x) * r.puts,
      0,
    );
    if (payout < min) {
      min = payout;
      maxPain = x;
    }
  }
  const peak = (side: 'calls' | 'puts') => rows.reduce((a, b) => (b[side] > a[side] ? b : a)).strike;
  return {
    symbol,
    expiry,
    asOf: now,
    spot,
    pcr: round(puts / calls),
    maxPain,
    callPeak: peak('calls'),
    putPeak: peak('puts'),
    rows,
  };
}
