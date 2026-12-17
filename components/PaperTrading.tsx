'use client';
import { useState, useEffect } from 'react';
import {
  closePosition,
  profit,
  readPortfolio,
  updatePortfolio,
  emptyPortfolio,
  type Portfolio,
} from '@/lib/paper';
import type { StockSummary } from '@/lib/types';
import { formatINR } from '@/lib/utils';
import { ist } from '@/lib/quote';
import { Button } from './ui/button';

export function PaperTrading({
  summary: q,
  status,
  onSelect,
  onForecast,
}: {
  summary: StockSummary | null;
  status: string;
  onSelect: (s: string) => void;
  onForecast: () => void;
}) {
  const [book, setBook] = useState<Portfolio | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    function sync() {
      try {
        setBook(readPortfolio());
        setMessage('');
      } catch {
        setMessage('Unable to read the saved portfolio. Check browser storage.');
      }
    }
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const save = async (fn: (p: Portfolio) => Portfolio) => {
    try {
      setBook(await updatePortfolio(fn));
      setMessage('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to update portfolio.');
    }
  };
  if (!book) return <p>{message || 'Loading portfolio…'}</p>;
  const open = book.trades.filter((t) => t.status === 'OPEN'),
    closed = book.trades.filter((t) => t.status === 'CLOSED');
  const realized = closed.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const reserved = open.reduce((sum, t) => sum + t.entryPrice * t.quantity, 0);
  const rate = closed.length
    ? ((100 * closed.filter((x) => (x.pnl || 0) > 0).length) / closed.length).toFixed(1) + '%'
    : '—';
  return (
    <div className="panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Paper portfolio</h2>
        <button
          className="text-xs border rounded-lg px-3 py-2"
          onClick={() => {
            if (confirm('Clear the local paper journal and reset cash to ₹1,00,000?')) save(emptyPortfolio);
          }}
        >
          Reset ₹1L
        </button>
      </div>
      <p className="text-sm text-muted-foreground">
        Stored in this browser. Prices and manual exits use the selected stock. No broker orders or automatic
        fills.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          ['Available cash', formatINR(book.balance)],
          ['Reserved', formatINR(reserved)],
          ['Realized P&L', formatINR(realized)],
          ['Win rate', rate],
        ].map(([k, v]) => (
          <div key={k} className="p-3 bg-secondary/40 rounded-xl">
            <small className="text-muted-foreground">{k}</small>
            <b className="block tabular-nums">{v}</b>
          </div>
        ))}
      </div>
      {message && (
        <p role="alert" className="text-amber-300">
          {message}
        </p>
      )}
      <h3 className="font-semibold">Open positions ({open.length})</h3>
      {!open.length && (
        <p className="text-sm">No open trades. Generate a forecast to check for a paper setup.</p>
      )}
      {open.map((t) => {
        const current = t.symbol === q?.symbol && status === 'Live';
        return (
          <div key={t.id} className="flex flex-wrap gap-4 justify-between items-center py-3 border-b">
            <div>
              <b>
                {t.symbol} · {t.type}
              </b>
              <p className="text-sm">
                {t.quantity} × {formatINR(t.entryPrice)} · Stop {formatINR(t.stopLoss)} · Target{' '}
                {formatINR(t.target1)}
              </p>
            </div>
            {current && q ? (
              <>
                <span>Open P&amp;L {formatINR(profit(t, q.current_price))}</span>
                <Button onClick={() => save((b) => closePosition(b, t.id, q, status))}>Exit</Button>
              </>
            ) : t.symbol !== q?.symbol ? (
              <Button variant="outline" onClick={() => onSelect(t.symbol)}>
                Load quote
              </Button>
            ) : (
              <span>Fresh quote required</span>
            )}
          </div>
        );
      })}
      <Button onClick={onForecast}>Open forecast →</Button>
      <h3 className="font-semibold">Trade journal ({closed.length})</h3>
      {closed.map((t) => (
        <div key={t.id} className="border-t py-3 text-sm flex flex-wrap gap-3 justify-between">
          <span>
            {t.symbol} · {t.type} · {t.quantity} shares
          </span>
          <span>
            {formatINR(t.entryPrice)} → {formatINR(t.exitPrice!)} · {formatINR(t.pnl!)}
          </span>
          <span>{ist(Date.parse(t.closedAt!))}</span>
        </div>
      ))}
    </div>
  );
}
