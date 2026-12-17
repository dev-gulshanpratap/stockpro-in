import type { PredictionResponse } from '@/lib/types';
export function BeginnerVerdict({
  prediction: p,
  expired,
  hi = false,
}: {
  prediction: PredictionResponse;
  expired: boolean;
  hi?: boolean;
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
        {!hi
          ? p.history_only
            ? 'Historical scenario only. Paper entry is disabled.'
            : expired
              ? 'Forecast expired. Refresh it to continue.'
              : wait
                ? 'No paper setup for this horizon.'
                : 'For paper practice only.'
          : p.history_only
            ? 'यह पुराना परिदृश्य है। पेपर ट्रेड की एंट्री बंद है।'
            : expired
              ? 'समय पूरा हो गया। फिर से अनुमान लगाएँ।'
              : wait
                ? 'अभी पेपर ट्रेड का संकेत नहीं है।'
                : 'केवल अभ्यास के लिए।'}
      </p>
    </div>
  );
}
