import { istDate, parseDays, type Holiday } from './sessions';
let stored: Holiday[] = [],
  until = 0,
  pending: Promise<Holiday[]> | undefined;
export function calendar() {
  if (until > Date.now()) return Promise.resolve(stored);
  return (pending ??= (async () => {
    try {
      const resp = await fetch('https://api.upstox.com/v2/market/holidays', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 21600 },
      });
      if (!resp.ok) throw Error();
      const rows = parseDays((await resp.json()).data);
      if (!rows.some((h) => h.date.slice(0, 4) === istDate(Date.now()).slice(0, 4))) throw Error();
      stored = rows;
      until = Date.now() + 21600000;
    } catch {
      until = Date.now() + 300000;
    }
    return stored;
  })().finally(() => {
    pending = undefined;
  }));
}
