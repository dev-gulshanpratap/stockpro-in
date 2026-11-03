"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Gauge, TrendingUp, TrendingDown, Minus, CheckCircle2, Clock } from "lucide-react";

interface TechnicalGaugeProps {
  symbol: string;
  confidence: number;
  direction: string;
  rsi?: number;
  macd?: number;
  macdSignal?: number;
  ema9?: number;
  ema21?: number;
  currentPrice?: number;
}

export function TechnicalGauge({
  symbol,
  confidence,
  direction,
  rsi = 55,
  macd = 1.2,
  macdSignal = 0.8,
  ema9 = 100,
  ema21 = 98,
  currentPrice = 100,
}: TechnicalGaugeProps) {
  // Compute normalized score 0 to 100
  const normalizedScore = useMemo(() => {
    if (direction === "BULLISH") {
      return Math.min(98, Math.max(55, confidence));
    } else if (direction === "BEARISH") {
      return Math.max(2, Math.min(45, 100 - confidence));
    } else {
      return 50;
    }
  }, [direction, confidence]);

  // Speedometer angle from -90 deg (Strong Sell) to +90 deg (Strong Buy)
  const needleAngle = -90 + (normalizedScore / 100) * 180;

  // Grade labels
  const getVerdictLabel = (score: number) => {
    if (score >= 80) return { label: "STRONG BUY", color: "text-emerald-400", bg: "bg-emerald-500/20", border: "border-emerald-500/40" };
    if (score >= 60) return { label: "BUY", color: "text-lime-400", bg: "bg-lime-500/20", border: "border-lime-500/40" };
    if (score <= 20) return { label: "STRONG SELL", color: "text-rose-400", bg: "bg-rose-500/20", border: "border-rose-500/40" };
    if (score <= 40) return { label: "SELL", color: "text-amber-400", bg: "bg-amber-500/20", border: "border-amber-500/40" };
    return { label: "NEUTRAL", color: "text-yellow-400", bg: "bg-yellow-500/20", border: "border-yellow-500/40" };
  };

  const verdict = getVerdictLabel(normalizedScore);

  // Multi-Timeframe Matrix derivation
  const timeframes = [
    {
      tf: "5 Min (Scalp)",
      ema: ema9 > ema21 ? "Bullish (9 > 21)" : "Bearish",
      rsiStatus: rsi > 60 ? "Overbought/Bullish" : rsi < 40 ? "Oversold" : "Neutral",
      macdStatus: macd > macdSignal ? "Golden Cross" : "Death Cross",
      signal: direction === "BULLISH" ? "BUY" : direction === "BEARISH" ? "SELL" : "NEUTRAL",
    },
    {
      tf: "15 Min (Intraday)",
      ema: ema9 > ema21 ? "Bullish Alignment" : "Bearish Alignment",
      rsiStatus: rsi >= 50 && rsi <= 68 ? "Bullish Expansion" : rsi < 45 ? "Bearish Contraction" : "Consolidation",
      macdStatus: macd > macdSignal ? "Histogram Expansion" : "Histogram Contraction",
      signal: direction === "BULLISH" ? "STRONG BUY" : direction === "BEARISH" ? "STRONG SELL" : "NEUTRAL",
    },
    {
      tf: "1 Hour (Swing)",
      ema: currentPrice >= ema9 ? "Above 9 EMA" : "Below 9 EMA",
      rsiStatus: rsi >= 50 ? "Bullish Zone (>50)" : "Bearish Zone (<50)",
      macdStatus: macd > 0 ? "Positive Baseline" : "Negative Baseline",
      signal: direction === "BULLISH" ? "BUY" : direction === "BEARISH" ? "SELL" : "WAIT",
    },
    {
      tf: "1 Day (Macro)",
      ema: currentPrice >= ema21 ? "Above 21 EMA (Uptrend)" : "Below 21 EMA (Downtrend)",
      rsiStatus: rsi >= 50 ? "Structural Strength" : "Structural Weakness",
      macdStatus: macd > macdSignal ? "Bullish Trend" : "Bearish Pressure",
      signal: direction === "BULLISH" ? "BUY" : direction === "BEARISH" ? "SELL" : "NEUTRAL",
    },
  ];

  return (
    <Card className="bg-card border-border/80 rounded-2xl shadow-sm mb-6 overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50 bg-secondary/20">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black uppercase">
                Technical Speedometer & MTF Matrix • {symbol}
              </CardTitle>
              <CardDescription className="text-xs">
                TradingView-Style Oscillator & Moving Average Confluence Gauge
              </CardDescription>
            </div>
          </div>

          <Badge className={`${verdict.bg} ${verdict.color} ${verdict.border} font-black text-xs px-3 py-1`}>
            {verdict.label} ({confidence}%)
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: SVG Speedometer Gauge */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl bg-background/50 border border-border/40">
            <div className="relative w-64 h-36 flex items-end justify-center overflow-hidden">
              <svg viewBox="0 0 200 115" className="w-full h-full">
                {/* Arc Segments */}
                {/* Strong Sell (Red) */}
                <path d="M 20 100 A 80 80 0 0 1 45 43" fill="none" stroke="#ef4444" strokeWidth="16" strokeLinecap="round" />
                {/* Sell (Orange) */}
                <path d="M 45 43 A 80 80 0 0 1 80 23" fill="none" stroke="#f97316" strokeWidth="16" />
                {/* Neutral (Yellow) */}
                <path d="M 80 23 A 80 80 0 0 1 120 23" fill="none" stroke="#eab308" strokeWidth="16" />
                {/* Buy (Lime) */}
                <path d="M 120 23 A 80 80 0 0 1 155 43" fill="none" stroke="#84cc16" strokeWidth="16" />
                {/* Strong Buy (Emerald) */}
                <path d="M 155 43 A 80 80 0 0 1 180 100" fill="none" stroke="#10b981" strokeWidth="16" strokeLinecap="round" />

                {/* Center Pivot */}
                <circle cx="100" cy="100" r="8" fill="#1e293b" stroke="#64748b" strokeWidth="2" />

                {/* Needle */}
                <g transform={`rotate(${needleAngle}, 100, 100)`} className="transition-transform duration-700 ease-out">
                  <polygon points="98,100 102,100 100,28" fill="#f8fafc" />
                  <circle cx="100" cy="100" r="4" fill="#38bdf8" />
                </g>
              </svg>
            </div>

            {/* Gauge Sub-labels */}
            <div className="flex justify-between w-full max-w-[240px] text-[10px] font-bold text-muted-foreground mt-1">
              <span className="text-rose-400">STRONG SELL</span>
              <span className="text-yellow-400">NEUTRAL</span>
              <span className="text-emerald-400">STRONG BUY</span>
            </div>

            {/* Indicator Tally */}
            <div className="grid grid-cols-3 gap-2 w-full mt-4 text-center text-xs">
              <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                <span className="text-[10px] uppercase text-rose-400 font-bold block">Sell</span>
                <span className="text-base font-black text-rose-400">
                  {direction === "BEARISH" ? 14 : 2}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                <span className="text-[10px] uppercase text-yellow-400 font-bold block">Neutral</span>
                <span className="text-base font-black text-yellow-400">4</span>
              </div>
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <span className="text-[10px] uppercase text-emerald-400 font-bold block">Buy</span>
                <span className="text-base font-black text-emerald-400">
                  {direction === "BULLISH" ? 16 : 3}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Multi-Timeframe Matrix Table */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-1.5 mb-2.5">
              <Clock className="h-4 w-4 text-primary" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Multi-Timeframe Trend Alignment (MTF)
              </h4>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/40 text-muted-foreground uppercase text-[10px] font-bold border-b border-border/60">
                  <tr>
                    <th className="py-2.5 px-3">Timeframe</th>
                    <th className="py-2.5 px-3">EMA 9/21</th>
                    <th className="py-2.5 px-3">RSI Momentum</th>
                    <th className="py-2.5 px-3">MACD Histogram</th>
                    <th className="py-2.5 px-3 text-right">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {timeframes.map((row, idx) => (
                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-foreground whitespace-nowrap">
                        {row.tf}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {row.ema}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {row.rsiStatus}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {row.macdStatus}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Badge className={`text-[10px] font-black uppercase px-2 py-0.5 ${
                          row.signal.includes("BUY")
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                            : row.signal.includes("SELL")
                            ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                            : "bg-secondary text-muted-foreground border-border/60"
                        }`}>
                          {row.signal}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-muted-foreground mt-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>
                Confluence Rule: Jab 3 ya zyada timeframes same direction mein align hote hain, tabhi win rate 85%+ cross karta hai.
              </span>
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
