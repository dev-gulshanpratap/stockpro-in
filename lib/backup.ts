import { positive } from './quote';
import { readPortfolio } from './paper';
const keys = [
  'stockprophet_watchlist',
  'stockprophet_paper_v2',
  'sp_forecast_journal_v3',
  'stockprophet_price_alerts',
];
const symbol = (s: any) => typeof s === 'string' && /^[A-Z0-9^][A-Z0-9&_.-]{0,47}$/.test(s);
const date = (s: any) => typeof s === 'string' && Number.isFinite(Date.parse(s));
const text = (s: any) => typeof s === 'string' && s.length < 1024;
export function validate(x: any) {
  const list = (v: any, f: (r: any) => boolean) => Array.isArray(v) && v.length <= 5000 && v.every(f);
  if (
    !x ||
    x.version !== 3 ||
    !list(x.watch, symbol) ||
    !Number.isFinite(x.paper?.balance) ||
    !list(
      x.paper.trades,
      (t) =>
        t &&
        symbol(t.symbol) &&
        text(t.id) &&
        ['BUY', 'SELL'].includes(t.type) &&
        ['OPEN', 'CLOSED'].includes(t.status) &&
        Number.isSafeInteger(t.quantity) &&
        positive(t.quantity) &&
        positive(t.entryPrice) &&
        date(t.openedAt) &&
        [t.stopLoss, t.target1, t.target2].every((v) => v == null || positive(v)) &&
        (t.status !== 'CLOSED' || (Number.isFinite(t.pnl) && positive(t.exitPrice) && date(t.closedAt))),
    ) ||
    !list(
      x.history,
      (r) =>
        r &&
        text(r.id) &&
        symbol(r.symbol) &&
        text(r.source) &&
        text(r.signal) &&
        typeof r.historical === 'boolean' &&
        [r.created, r.due, r.anchor, r.base, r.target, r.minutes].every(positive) &&
        [r.created, r.due, r.anchor].every((t) => t < 8640000000000000) &&
        (r.actual == null || positive(r.actual)),
    ) ||
    !list(
      x.alerts,
      (r) =>
        r &&
        text(r.id) &&
        symbol(r.symbol) &&
        text(r.note) &&
        text(r.createdAt) &&
        ['ABOVE', 'BELOW'].includes(r.condition) &&
        positive(r.targetPrice) &&
        typeof r.triggered === 'boolean',
    )
  )
    throw Error('Invalid backup');
  return x;
}
export function snapshot(watch: string[]) {
  return validate({
    version: 3,
    watch,
    paper: readPortfolio(),
    history: JSON.parse(localStorage.getItem(keys[2]) || '[]'),
    alerts: JSON.parse(localStorage.getItem(keys[3]) || '[]'),
  });
}
export function restore(x: any) {
  validate(x);
  const old = keys.map((k) => localStorage.getItem(k));
  try {
    [x.watch, x.paper, x.history, x.alerts].forEach((value, i) =>
      localStorage.setItem(keys[i], JSON.stringify(value)),
    );
  } catch (err) {
    old.forEach((v, i) => (v == null ? localStorage.removeItem(keys[i]) : localStorage.setItem(keys[i], v)));
    throw err;
  }
}
