"use client";

import { CheckCircle2, XCircle, PauseCircle, Activity, Compass, Flame } from "lucide-react";
import { Badge } from "./ui/badge";
import { formatINR } from "@/lib/utils";
import type { PredictionSignal, PricePoint } from "@/lib/types";

interface BeginnerVerdictProps {
  symbol: string;
  currentPrice: number;
  signal: PredictionSignal;
  pred15m: PricePoint;
}

export function BeginnerVerdict({ symbol, currentPrice, signal, pred15m }: BeginnerVerdictProps) {
  const isHighAccuracy = signal.confidence >= 85;
  const isBullish = signal.direction.includes("BULLISH");
  const isBearish = signal.direction.includes("BEARISH");

  let statusType: "BUY" | "SELL" | "WAIT" = "WAIT";
  if (isHighAccuracy && isBullish) statusType = "BUY";
  else if (isHighAccuracy && isBearish) statusType = "SELL";

  return (
    <div className={`p-4 rounded-2xl border-2 mb-6 transition-all shadow-md ${
      statusType === "BUY"
        ? "bg-gradient-to-r from-emerald-950/40 via-emerald-900/20 to-background border-emerald-500/50"
        : statusType === "SELL"
        ? "bg-gradient-to-r from-red-950/40 via-red-900/20 to-background border-red-500/50"
        : "bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-background border-amber-500/50"
    }`}>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left: Traffic light badge & Verdict title */}
        <div className="flex items-center gap-3.5">
          <div className={`p-3 rounded-2xl flex items-center justify-center ${
            statusType === "BUY"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
              : statusType === "SELL"
              ? "bg-red-500/20 text-red-400 border border-red-500/40"
              : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
          }`}>
            {statusType === "BUY" ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            ) : statusType === "SELL" ? (
              <XCircle className="h-7 w-7 text-red-400" />
            ) : (
              <PauseCircle className="h-7 w-7 text-amber-400" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Beginner AI Verdict
              </span>
              <Badge className={`text-xs font-black uppercase px-2.5 py-0.5 ${
                statusType === "BUY"
                  ? "bg-emerald-500 text-black font-extrabold"
                  : statusType === "SELL"
                  ? "bg-red-500 text-white font-extrabold"
                  : "bg-amber-500 text-black font-extrabold"
              }`}>
                {statusType === "BUY"
                  ? "🟢 BUY (Kareedna Sahi Hai)"
                  : statusType === "SELL"
                  ? "🔴 SELL / EXIT (Bikwali Karein)"
                  : "🟡 WAIT / RUKO (Abhi Risk Hai)"}
              </Badge>
            </div>

            <h4 className="text-lg font-bold text-foreground mt-1">
              {statusType === "BUY" && (
                <span className="text-emerald-400">
                  Strong Bullish Momentum • {signal.confidence}% Win Probability
                </span>
              )}
              {statusType === "SELL" && (
                <span className="text-red-400">
                  Strong Bearish Breakdown • Downside Risk High ({signal.confidence}% Confidence)
                </span>
              )}
              {statusType === "WAIT" && (
                <span className="text-amber-400">
                  85% Rule Active • Consolidation / No Clear Trend (Wait for Breakout)
                </span>
              )}
            </h4>
          </div>
        </div>

        {/* Right: Quick Action Summary in Plain Hindi */}
        <div className="bg-background/60 backdrop-blur-sm px-4 py-2.5 rounded-xl border border-border/50 text-xs w-full md:w-auto">
          {statusType === "BUY" && (
            <div className="space-y-1">
              <p className="font-semibold text-emerald-400">
                ✅ Buyers fully control mein hain.
              </p>
              <p className="text-muted-foreground">
                Stop loss: <b>{formatINR(signal.stop_loss ?? signal.support_level)}</b> lagakar Target <b>{formatINR(signal.target_1 ?? signal.resistance_level)}</b> plan karein.
              </p>
            </div>
          )}

          {statusType === "SELL" && (
            <div className="space-y-1">
              <p className="font-semibold text-red-400">
                ❌ Sellers heavy hain, price gir sakti hai.
              </p>
              <p className="text-muted-foreground">
                Naya paisa invest mat karein ya exit/short karein (Stop Loss: <b>{formatINR(signal.stop_loss ?? signal.resistance_level)}</b>).
              </p>
            </div>
          )}

          {statusType === "WAIT" && (
            <div className="space-y-1">
              <p className="font-semibold text-amber-400">
                💡 Pro Confluence Rule: Capital safe rakhein.
              </p>
              <p className="text-muted-foreground">
                Jab tak 85%+ confirmation na ho, breakout ka wait karein.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Institutional Confluence Pill Strip */}
      <div className="mt-3 pt-3 border-t border-border/40 flex flex-wrap items-center gap-2 text-xs">
        {signal.detected_pattern && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>🕯️ Pattern:</span>
            <span className="text-foreground font-semibold">{signal.detected_pattern}</span>
          </div>
        )}

        {signal.nifty_confluence && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>🌐 NIFTY Trend:</span>
            <span className={signal.nifty_confluence === 'ALIGNED' ? 'text-emerald-400 font-semibold' : signal.nifty_confluence === 'DIVERGENT' ? 'text-amber-400 font-semibold' : 'text-foreground font-semibold'}>
              {signal.nifty_confluence === 'ALIGNED' ? '✅ Bullish Confluence' : signal.nifty_confluence === 'DIVERGENT' ? '⚠️ Divergent (Headwind)' : 'Neutral Market'}
            </span>
          </div>
        )}

        {signal.pcr_signal && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>📊 Options Flow:</span>
            <span className="text-foreground font-semibold">{signal.pcr_signal}</span>
          </div>
        )}

        {signal.india_vix && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>⚡ VIX:</span>
            <span className="text-foreground font-semibold">{signal.india_vix}</span>
          </div>
        )}

        {signal.rs_alpha !== undefined && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>🚀 RS Alpha:</span>
            <span className={signal.rs_alpha >= 0 ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
              {signal.rs_alpha >= 0 ? "+" : ""}{signal.rs_alpha}%
            </span>
          </div>
        )}

        {signal.cpr_data && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>📐 CPR:</span>
            <span className="text-foreground font-semibold">{signal.cpr_data.day_type}</span>
          </div>
        )}

        {signal.atr && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium">
            <span>🎯 ATR:</span>
            <span className="text-foreground font-semibold">₹{signal.atr}</span>
          </div>
        )}

        {signal.risk_reward_ratio && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 border border-primary/30 text-primary font-bold">
            <span>⚖️ R:R Ratio:</span>
            <span>{signal.risk_reward_ratio}</span>
          </div>
        )}
      </div>
    </div>
  );
}
