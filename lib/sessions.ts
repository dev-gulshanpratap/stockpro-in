export type Holiday = { date: string; name: string; markets: string[] };
export const istDate = (stamp: number) => new Date(stamp + 19800000).toISOString().slice(0, 10);
export const exchangeOf = (symbol: string) => (symbol.endsWith('.BO') || symbol === '^BSESN' ? 'BSE' : 'NSE');
export function schedule(at: number, symbol: string, days: Holiday[] = []) {
  const d = new Date(at + 19800000),
    minute = d.getUTCHours() * 60 + d.getUTCMinutes();
  const exchange = exchangeOf(symbol);
  const holiday = days.find((h) => h.date === istDate(at) && h.markets.includes(exchange));
  const regular = d.getUTCDay() % 6 !== 0 && !holiday;
  const status =
    regular && minute >= 555 && minute < 930
      ? 'open'
      : regular && minute >= 540 && minute < 555
        ? 'pre-market'
        : 'closed';
  return { status, exchange, holiday: holiday?.name };
}
export function parseDays(input: any[]): Holiday[] {
  if (!Array.isArray(input)) return [];
  return input
    .flatMap((d) => {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(d?.date) ||
        !Array.isArray(d.closed_exchanges) ||
        d.holiday_type === 'SETTLEMENT_HOLIDAY'
      )
        return [];
      const markets = ['NSE', 'BSE'].filter(
        (m) => d.closed_exchanges.includes(m) || d.closed_exchanges.includes(m + '_EQ'),
      );
      return markets.length
        ? [{ date: d.date, name: String(d.description || 'Trading holiday').slice(0, 100), markets }]
        : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
