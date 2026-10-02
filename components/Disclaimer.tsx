import { AlertTriangle } from "lucide-react";

export function Disclaimer() {
  return (
    <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-center text-sm text-amber-500 flex items-center justify-center gap-2">
      <AlertTriangle className="h-4 w-4" />
      <span>
        <strong>⚠️ Educational Tool Only</strong> — AI predictions are based on statistical models and technical analysis. This is NOT investment advice. Stock market involves risk. Past performance ≠ future results.
      </span>
    </div>
  );
}
