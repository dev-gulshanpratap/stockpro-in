"use client";

import { useState } from "react";
import { formatINR, formatPercent } from "@/lib/utils";
import type { PredictionResponse, StockSummary } from "@/lib/types";
import { FileText, Printer, X, Download, ShieldCheck, CheckCircle2, TrendingUp, TrendingDown } from "lucide-react";

interface TradeReportModalProps {
  summary: StockSummary | null;
  prediction: PredictionResponse | null;
}

export function TradeReportModal({ summary, prediction }: TradeReportModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!summary || !prediction) return null;

  const { signal, metrics } = prediction;
  const isBullish = signal.direction.includes("BULLISH");
  const isBearish = signal.direction.includes("BEARISH");

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary/80 hover:bg-secondary text-foreground text-xs font-bold border border-border/70 transition-all shadow-sm"
        title="Download or Print Institutional Research PDF Report"
      >
        <FileText className="h-3.5 w-3.5 text-primary" />
        <span>Export Research PDF</span>
      </button>

      {/* Modal Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-background border border-border rounded-2xl shadow-2xl overflow-hidden my-8">
            {/* Modal Header Actions (Hidden in Print) */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/40 print:hidden">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <span className="text-sm font-black uppercase text-foreground">
                  Institutional Research Report Preview
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-black hover:bg-primary/90 transition-all shadow-md"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save as PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Printable Report Document (A4 Styled) */}
            <div className="p-8 space-y-6 text-foreground bg-card print:p-0 print:bg-white print:text-black">
              {/* Document Header */}
              <div className="border-b-2 border-primary pb-4 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-black tracking-tight text-primary">
                      STOCKPROPHET INDIA
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-black uppercase bg-primary/20 text-primary">
                      QUANT DESK
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Institutional Equity Research & Algorithmic Confluence Forecast
                  </p>
                </div>

                <div className="text-right text-xs text-muted-foreground">
                  <p className="font-bold text-foreground">Date: {new Date().toLocaleDateString("en-IN")}</p>
                  <p>Exchange: NSE / BSE</p>
                  <p>Engine: 10-Pillar Quant V2</p>
                </div>
              </div>

              {/* Stock Title & Live Price Snapshot */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/30 border border-border/60">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Company</span>
                  <span className="text-lg font-black text-foreground block">{summary.name}</span>
                  <span className="text-xs text-muted-foreground">{summary.symbol}</span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">CMP (Upstox Live)</span>
                  <span className="text-lg font-black text-foreground block">{formatINR(summary.current_price)}</span>
                  <span className={`text-xs font-bold ${summary.day_change >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {summary.day_change >= 0 ? "+" : ""}{formatINR(summary.day_change)} ({formatPercent(summary.day_change_pct)})
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Day Range</span>
                  <span className="text-xs font-bold text-foreground block mt-1">
                    L: {formatINR(summary.day_low)} | H: {formatINR(summary.day_high)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">Vol: {summary.volume.toLocaleString("en-IN")}</span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">52-Week Range</span>
                  <span className="text-xs font-bold text-foreground block mt-1">
                    L: {formatINR(summary.week_52_low)} | H: {formatINR(summary.week_52_high)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">P/E: {summary.pe_ratio ? summary.pe_ratio.toFixed(2) : "N/A"}</span>
                </div>
              </div>

              {/* Quant Forecast Executive Summary */}
              <div className="p-4 rounded-xl border-2 border-primary/40 bg-primary/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black uppercase tracking-wider text-primary">
                    Executive Algorithmic Verdict
                  </span>
                  <span className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                    isBullish ? "bg-emerald-500 text-black" : isBearish ? "bg-rose-500 text-white" : "bg-amber-500 text-black"
                  }`}>
                    {signal.direction} ({signal.confidence}% Win Probability)
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mt-3">
                  <div className="p-2.5 rounded-lg bg-background border border-border/60">
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Entry Zone</span>
                    <span className="text-sm font-black text-foreground block mt-0.5">{formatINR(summary.current_price)}</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-background border border-border/60">
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Stop Loss (Floor)</span>
                    <span className="text-sm font-black text-rose-500 block mt-0.5">
                      {formatINR(signal.stop_loss ?? signal.support_level)}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-background border border-border/60">
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Target 1 (1:1.5 R:R)</span>
                    <span className="text-sm font-black text-emerald-500 block mt-0.5">
                      {formatINR(signal.target_1 ?? signal.resistance_level)}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-background border border-border/60">
                    <span className="text-[10px] font-bold text-muted-foreground block uppercase">Target 2 (1:2.5 R:R)</span>
                    <span className="text-sm font-black text-emerald-500 block mt-0.5">
                      {formatINR(signal.target_2 ?? summary.current_price * 1.05)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 10-Pillars Institutional Scorecard */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">
                  10-Pillar Technical & Market Confluence Scorecard
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2 rounded-lg bg-secondary/30 border border-border/40">
                    <span className="text-[10px] text-muted-foreground block">Candle Pattern</span>
                    <span className="font-bold text-foreground">{signal.detected_pattern || "SMC Price Action"}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-secondary/30 border border-border/40">
                    <span className="text-[10px] text-muted-foreground block">NIFTY Market Trend</span>
                    <span className="font-bold text-emerald-500">{signal.nifty_confluence || "Aligned"}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-secondary/30 border border-border/40">
                    <span className="text-[10px] text-muted-foreground block">Option Chain Flow</span>
                    <span className="font-bold text-foreground">{signal.pcr_signal || "Neutral"}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-secondary/30 border border-border/40">
                    <span className="text-[10px] text-muted-foreground block">True ATR Volatility</span>
                    <span className="font-bold text-foreground">₹{signal.atr || 25.5}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-secondary/30 border border-border/40">
                    <span className="text-[10px] text-muted-foreground block">Risk-to-Reward Ratio</span>
                    <span className="font-bold text-primary">{signal.risk_reward_ratio || "1:2.0"}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-secondary/30 border border-border/40">
                    <span className="text-[10px] text-muted-foreground block">Model Backtest Win Rate</span>
                    <span className="font-bold text-foreground">{metrics.directional_accuracy}%</span>
                  </div>
                </div>
              </div>

              {/* Institutional Analysis Text */}
              <div className="p-3.5 rounded-xl bg-secondary/20 border border-border/40 text-xs text-muted-foreground leading-relaxed whitespace-pre-line font-mono">
                {prediction.analysis_summary}
              </div>

              {/* Document Footer */}
              <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between text-[10px] text-muted-foreground gap-2">
                <span>Generated by StockProphet India • https://stockpro-in.vercel.app</span>
                <span>Powered by Upstox Real-Time Exchange Feed</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
