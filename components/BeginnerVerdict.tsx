import type { PredictionResponse } from '@/lib/types';
export function BeginnerVerdict({
  prediction: p,
  expired,
}: {
  prediction: PredictionResponse;
  expired: boolean;
}) {
  const wait = expired || p.history_only || p.signal.direction === 'NEUTRAL';
  return (
    <div
      role="status"
      className={
        'border rounded-xl px-4 py-3 ' +
        (wait
          ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
          : 'bg-teal-500/10 border-teal-400/30 text-teal-200')
      }
    >
      <b>{wait ? 'WAIT' : p.signal.direction + ' · Paper scenario'}</b>
      <p className="text-sm mt-1">
        {p.history_only
          ? 'Yeh historical scenario hai. Is par paper entry band hai.'
          : expired
            ? 'Yeh forecast purana hai. Refresh karein.'
            : wait
              ? 'Abhi koi paper trade setup active nahi hai.'
              : 'Yeh practice ke liye simulated setup hai.'}
      </p>
    </div>
  );
}
