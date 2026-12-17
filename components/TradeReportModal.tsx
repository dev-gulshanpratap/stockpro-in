'use client';
import { useState } from 'react';
import { formatINR } from '@/lib/utils';
import { ist } from '@/lib/quote';
import type { PredictionResponse, StockSummary } from '@/lib/types';
export function TradeReportModal({
  summary,
  prediction: p,
}: {
  summary: StockSummary | null;
  prediction: PredictionResponse | null;
}) {
  const [open, setOpen] = useState(false);
  if (!summary || !p || summary.symbol !== p.symbol) return null;
  const last = p.trajectory.at(-1)!;
  return (
    <>
      <button type="button" className="text-xs px-3 py-2 border rounded-xl" onClick={() => setOpen(true)}>
        Export report
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4 print:static"
          role="dialog"
          aria-modal="true"
          aria-label="Forecast report"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
        >
          <article
            id="print-report"
            className="bg-card border rounded-2xl p-6 max-w-lg space-y-4 max-h-[90vh] overflow-auto"
          >
            <h2 className="font-bold text-xl">StockProphet India · {p.symbol}</h2>
            <p>
              {ist(Date.parse(p.as_of))} · Reference {formatINR(p.current_price)} · {p.horizon_minutes}{' '}
              minutes
            </p>
            <p>
              Adjusted forecast {formatINR(last.predicted_price)} · Adjusted range (10th–90th percentiles){' '}
              {formatINR(last.lower_bound)} – {formatINR(last.upper_bound)}
            </p>
            <p>
              {p.signal.direction} · Agreement {p.signal.strength}/100
            </p>
            <p>{p.analysis_summary}</p>
            <p className="text-sm">
              Historical simulation for education. Pattern agreement is not a win probability. No orders are
              placed.
            </p>
            <div className="flex gap-4 print:hidden">
              <button autoFocus onClick={() => setOpen(false)}>
                Close
              </button>
              <button className="font-bold text-teal-300" onClick={() => window.print()}>
                Print / Save PDF
              </button>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
