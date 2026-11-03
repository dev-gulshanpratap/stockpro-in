"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { formatINR, formatPercent } from "@/lib/utils";
import { ShieldAlert, Target, TrendingUp, TrendingDown, DollarSign, Calculator, Share2, Check, Play, MessageCircle, Send } from "lucide-react";
import type { PredictionSignal, PricePoint } from "@/lib/types";

interface TradeTicketProps {
  symbol: string;
  currentPrice: number;
  signal: PredictionSignal;
  pred15m: PricePoint;
  predCustom: PricePoint;
}

const round = (val: number) => Math.round(val * 100) / 100;

export function TradeTicket({ symbol, currentPrice, signal, pred15m, predCustom }: TradeTicketProps) {
  const [capital, setCapital] = useState<number>(25000);
  const [copied, setCopied] = useState<boolean>(false);
  const [paperExecuted, setPaperExecuted] = useState<boolean>(false);

  const isBullish = signal.direction.includes("BULLISH");
  const isBearish = signal.direction.includes("BEARISH");
  const isHighProbability = signal.confidence >= 85;

  // Compute institutional risk & reward targets using ATR & Quant Engine
  const atrEstimate = signal.atr ?? Math.max(currentPrice * 0.015, Math.abs(signal.resistance_level - signal.support_level) / 2);

  const entryLow = round(isBullish ? currentPrice * 0.998 : currentPrice * 1.002);
  const entryHigh = round(isBullish ? currentPrice * 1.002 : currentPrice * 0.998);

  const stopLoss = round(
    signal.stop_loss ?? (
      isBullish
        ? Math.min(signal.support_level, currentPrice - atrEstimate)
        : Math.max(signal.resistance_level, currentPrice + atrEstimate)
    )
  );

  const target1 = round(
    signal.target_1 ?? (
      isBullish
        ? Math.max(predCustom.predicted_price, currentPrice + (1.5 * atrEstimate))
        : Math.min(predCustom.predicted_price, currentPrice - (1.5 * atrEstimate))
    )
  );

  const target2 = round(
    signal.target_2 ?? (
      isBullish
        ? currentPrice + (2.5 * atrEstimate)
        : currentPrice - (2.5 * atrEstimate)
    )
  );

  const riskPerShare = Math.max(0.1, Math.abs(currentPrice - stopLoss));
  const rewardPerShare = Math.max(0.1, Math.abs(target1 - currentPrice));
  const riskRewardRatio = signal.risk_reward_ratio ? signal.risk_reward_ratio.replace("1:", "") : (rewardPerShare / riskPerShare).toFixed(1);

  // Position Sizing Calculation
  const maxRiskCapital = capital * 0.02; // 2% portfolio risk rule
  const quantityByRisk = Math.max(1, Math.floor(maxRiskCapital / riskPerShare));
  const quantityByCapital = Math.max(1, Math.floor(capital / currentPrice));
  const recommendedQty = Math.min(quantityByRisk, quantityByCapital);
  const totalInvestment = recommendedQty * currentPrice;
  const maxLoss = recommendedQty * riskPerShare;
  const potentialProfitT1 = recommendedQty * rewardPerShare;
  const potentialProfitT2 = recommendedQty * Math.abs(target2 - currentPrice);

  function round(num: number): number {
    return Math.round(num * 100) / 100;
  }

  const handleExecutePaperTrade = () => {
    try {
      const savedTrades = JSON.parse(localStorage.getItem('stockprophet_paper_trades') || '[]');
      const savedBalance = parseFloat(localStorage.getItem('stockprophet_paper_balance') || '100000');

      const tradeInvestment = currentPrice * recommendedQty;
      if (tradeInvestment > savedBalance) {
        alert(`Insufficient Virtual Balance! Available: ₹${savedBalance.toLocaleString('en-IN')}`);
        return;
      }

      const newTrade = {
        id: 'PT-' + Date.now(),
        symbol,
        type: isBearish ? 'SELL' : 'BUY',
        entryPrice: currentPrice,
        quantity: recommendedQty,
        stopLoss,
        target1,
        target2,
        openedAt: new Date().toISOString(),
        status: 'OPEN',
      };

      const updatedTrades = [newTrade, ...savedTrades];
      const updatedBalance = Math.round((savedBalance - tradeInvestment) * 100) / 100;

      localStorage.setItem('stockprophet_paper_trades', JSON.stringify(updatedTrades));
      localStorage.setItem('stockprophet_paper_balance', updatedBalance.toString());

      setPaperExecuted(true);
      window.dispatchEvent(new Event('storage'));
      setTimeout(() => setPaperExecuted(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const getShareText = () => {
    return `📊 *StockProphet Pro Trade Setup: ${symbol}*\n` +
      `🎯 Signal: *${signal.direction}* (${signal.confidence}% Win Probability)\n` +
      `⚡ Entry Zone: ₹${entryLow} - ₹${entryHigh}\n` +
      `🛑 Stop Loss: ₹${stopLoss}\n` +
      `🚀 Target 1: ₹${target1} (1:1.5 R:R)\n` +
      `🚀 Target 2: ₹${target2} (1:2.5 R:R)\n` +
      `⚖️ Risk-Reward: 1:${riskRewardRatio} (True ATR: ₹${atrEstimate})\n` +
      (signal.cpr_data ? `📐 CPR: ${signal.cpr_data.day_type} | VIX: ${signal.india_vix || 15}\n` : '') +
      (signal.detected_pattern ? `🕯️ Pattern: ${signal.detected_pattern}\n` : '') +
      `🌐 Track Live: https://stockpro-in.vercel.app`;
  };

  const handleShare = () => {
    const text = getShareText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWhatsAppShare = () => {
    const text = getShareText();
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleTelegramShare = () => {
    const text = getShareText();
    window.open(`https://t.me/share/url?url=${encodeURIComponent('https://stockpro-in.vercel.app')}&text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <Card className="bg-card border-2 border-primary/30 rounded-2xl overflow-hidden shadow-lg mb-6">
      {/* Ticket Header */}
      <div className={`p-4 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
        isBullish ? "bg-emerald-950/20 border-emerald-800/40" : isBearish ? "bg-red-950/20 border-red-800/40" : "bg-secondary/40 border-border/50"
      }`}>
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${isBullish ? "bg-emerald-500/20 text-emerald-400" : isBearish ? "bg-red-500/20 text-red-400" : "bg-secondary text-muted-foreground"}`}>
            {isBullish ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black tracking-wide text-foreground uppercase">
                Institutional Trade Ticket • {symbol}
              </h3>
              <Badge className={isHighProbability ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold" : "bg-amber-500/20 text-amber-400 border-amber-500/40 font-bold"}>
                {isHighProbability ? "🔥 High Probability (>85%)" : "🟡 Consolidation / Rangebound"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>Strict 1:{riskRewardRatio} R:R Envelope</span>
              <span>•</span>
              <span>ATR: ₹{atrEstimate}</span>
              {signal.detected_pattern && (
                <>
                  <span>•</span>
                  <span className="text-foreground font-medium">{signal.detected_pattern}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExecutePaperTrade}
            disabled={paperExecuted}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all shadow-sm ${
              paperExecuted
                ? "bg-emerald-500 text-black shadow-emerald-500/20"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            {paperExecuted ? <Check className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            <span>{paperExecuted ? "Order Placed in Virtual Wallet!" : "🎮 Execute Paper Trade (Demo)"}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-foreground text-xs font-semibold border border-border/60 transition-colors"
            title="Copy text to clipboard"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5 text-primary" />}
            <span>{copied ? "Copied!" : "Copy"}</span>
          </button>

          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-sm"
            title="Share directly to WhatsApp"
          >
            <MessageCircle className="h-3.5 w-3.5 fill-current" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleTelegramShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/90 hover:bg-sky-600 text-white text-xs font-bold transition-all shadow-sm"
            title="Share directly to Telegram"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Telegram</span>
          </button>
        </div>
      </div>

      <CardContent className="p-5">
        {/* Visual 4-Level Matrix Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {/* Entry Zone */}
          <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Target className="h-3.5 w-3.5 text-primary" /> Entry Zone
            </span>
            <div className="mt-2">
              <span className="text-lg font-black text-foreground">
                ₹{entryLow} - ₹{entryHigh}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">CMP: {formatINR(currentPrice)}</p>
            </div>
          </div>

          {/* Stop Loss (Invalidation) */}
          <div className="p-3.5 rounded-xl bg-red-950/20 border border-red-800/40 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5 text-red-400" /> Stop Loss (SL)
            </span>
            <div className="mt-2">
              <span className="text-lg font-black text-red-400">
                {formatINR(stopLoss)}
              </span>
              <p className="text-[10px] text-red-400/80 mt-0.5">Risk: -{formatINR(riskPerShare)} ({formatPercent(-((riskPerShare / currentPrice) * 100))})</p>
            </div>
          </div>

          {/* Target 1 */}
          <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-800/40 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> Target 1 (1.5x)
            </span>
            <div className="mt-2">
              <span className="text-lg font-black text-emerald-400">
                {formatINR(target1)}
              </span>
              <p className="text-[10px] text-emerald-400/80 mt-0.5">Gain: +{formatINR(rewardPerShare)} ({formatPercent(((rewardPerShare / currentPrice) * 100))})</p>
            </div>
          </div>

          {/* Target 2 (Runner) */}
          <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-800/40 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> Target 2 (Extended)
            </span>
            <div className="mt-2">
              <span className="text-lg font-black text-emerald-400">
                {formatINR(target2)}
              </span>
              <p className="text-[10px] text-emerald-400/80 mt-0.5">R:R Ratio: <b className="text-primary font-bold">1 : {riskRewardRatio}</b></p>
            </div>
          </div>
        </div>

        {/* Position Size & Risk Calculator */}
        <div className="p-4 rounded-xl bg-secondary/20 border border-border/50">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-border/40">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-primary" />
              <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                Capital & Position Size Calculator
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-muted-foreground whitespace-nowrap">Your Capital: ₹</span>
              <Input
                type="number"
                value={capital}
                onChange={(e) => setCapital(Math.max(1000, Number(e.target.value) || 0))}
                className="h-8 w-28 text-xs font-bold bg-background border-muted"
                step="5000"
              />
            </div>
          </div>

          {/* Sizing Output Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-card border border-border/40">
              <span className="text-muted-foreground block text-[10px] uppercase font-bold">Buy Quantity</span>
              <span className="text-base font-black text-primary mt-1 block">
                {recommendedQty} Shares
              </span>
              <span className="text-[10px] text-muted-foreground">Investment: {formatINR(totalInvestment)}</span>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/40">
              <span className="text-muted-foreground block text-[10px] uppercase font-bold">Max Risk (If SL Hit)</span>
              <span className="text-base font-black text-red-400 mt-1 block">
                -{formatINR(maxLoss)}
              </span>
              <span className="text-[10px] text-muted-foreground">Portfolio: -{((maxLoss / capital) * 100).toFixed(1)}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/40">
              <span className="text-muted-foreground block text-[10px] uppercase font-bold">Target 1 Profit</span>
              <span className="text-base font-black text-emerald-400 mt-1 block">
                +{formatINR(potentialProfitT1)}
              </span>
              <span className="text-[10px] text-muted-foreground">ROI: +{((potentialProfitT1 / totalInvestment) * 100).toFixed(1)}%</span>
            </div>

            <div className="p-2.5 rounded-lg bg-card border border-border/40">
              <span className="text-muted-foreground block text-[10px] uppercase font-bold">Target 2 Profit</span>
              <span className="text-base font-black text-emerald-400 mt-1 block">
                +{formatINR(potentialProfitT2)}
              </span>
              <span className="text-[10px] text-muted-foreground">ROI: +{((potentialProfitT2 / totalInvestment) * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
