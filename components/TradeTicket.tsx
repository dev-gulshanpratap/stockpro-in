'use client';
import { useEffect, useState } from 'react';
import { formatINR } from '@/lib/utils';
import { expired, readPortfolio, enter, sizeForPaper, updatePortfolio } from '@/lib/paper';
import type { PredictionResponse, StockSummary } from '@/lib/types';
import { Button } from './ui/button';

export function TradeTicket({
  prediction: p,
  summary: q,
  status,
  now,
  onOpen,
}: {
  prediction: PredictionResponse;
  summary: StockSummary | null;
  status: string;
  now: number;
  onOpen: () => void;
}) {
  const [capital, setCapital] = useState('25000');
  const [balance, setBalance] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    function sync() {
      try {
        setBalance(readPortfolio().balance);
      } catch {
        setMessage('Browser storage unavailable.');
      }
    }
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const s = p.signal;
  if (
    p.history_only ||
    expired(p, now) ||
    s.direction === 'NEUTRAL' ||
    s.strength < 85 ||
    !q ||
    p.symbol !== q.symbol ||
    !s.stop_loss ||
    !s.target_1 ||
    !s.target_2
  )
    return null;
  const v = sizeForPaper(+capital, balance, q.current_price, s.stop_loss, s.target_1, s.direction);
  const label = s.direction === 'BULLISH' ? 'Long' : 'Short';
  const issue =
    status !== 'Live' ? 'Paper entry requires a fresh Upstox quote during market hours.' : v.reason;
  const text = [
    'StockProphet · Paper simulation',
    p.symbol,
    label,
    q.current_price,
    'Stop',
    s.stop_loss,
    'Targets',
    s.target_1,
    s.target_2,
    'Educational example only',
  ].join(' ');
  const submit = async () => {
    setBusy(true);
    try {
      const next = await updatePortfolio((book) => enter(book, q, status, p, +capital));
      setBalance(next.balance);
      setSaved(true);
      setMessage('Saved to paper portfolio.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">
          Paper trade · {label} · {p.symbol}
        </h3>
        <button className="text-teal-300 text-sm" onClick={onOpen}>
          View portfolio →
        </button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Entry', q.current_price],
          ['Stop', s.stop_loss],
          ['Target 1', s.target_1],
          ['Target 2', s.target_2],
        ].map(([k, val]) => (
          <div key={k} className="bg-secondary/50 rounded-xl p-3">
            <span className="text-xs text-muted-foreground">{k}</span>
            <b className="block">{formatINR(+val)}</b>
          </div>
        ))}
      </div>
      <label className="block text-sm">
        Capital (₹){' '}
        <input
          className="bg-secondary rounded px-3 py-2 w-36"
          type="number"
          step=".01"
          min="0"
          value={capital}
          onChange={(e) => setCapital(e.target.value)}
        />{' '}
        · Available {formatINR(balance)}
      </label>
      <p>
        {v.qty} shares · {formatINR(v.amount)} reserved · Planned loss {formatINR(v.plannedRisk)}{' '}
        {v.ratio > 0 ? '· Risk / reward 1 : ' + v.ratio.toFixed(2) : ''}
      </p>
      <p className="text-xs text-muted-foreground">
        Full cash reserved for either direction. Planned loss at stop is capped at 2% of the smaller of
        capital and free cash. No automatic exits, fees, gaps or leverage are simulated.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={!!issue || saved || busy} onClick={submit}>
          {saved ? 'Recorded' : 'Execute paper trade'}
        </Button>
        {!issue && (
          <>
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(text)
                  .then(() => setMessage('Copied'))
                  .catch(() => setMessage('Clipboard unavailable'))
              }
            >
              Copy
            </button>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={'https://api.whatsapp.com/send?text=' + encodeURIComponent(text)}
            >
              WhatsApp
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={
                'https://t.me/share/url?url=' +
                encodeURIComponent('https://stockpro-in.vercel.app') +
                '&text=' +
                encodeURIComponent(text)
              }
            >
              Telegram
            </a>
          </>
        )}
      </div>
      <p role="status" className="text-amber-300 text-sm">
        {message || issue}
      </p>
    </div>
  );
}
