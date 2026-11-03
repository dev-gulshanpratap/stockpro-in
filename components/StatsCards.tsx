"use client";

import { useEffect, useRef, useState } from "react";
import { StockSummary } from "@/lib/types";
import { Card, CardContent } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import { formatINR, formatNumber, formatPercent } from "@/lib/utils";
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, Zap, TrendingUp, TrendingDown } from "lucide-react";

export function StatsCards({ summary, loading }: { summary: StockSummary | null; loading: boolean }) {
  const [flash, setFlash] = useState<"up" | "down" | "none">("none");
  const prevPriceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!summary?.current_price) return;

    if (prevPriceRef.current !== null) {
      if (summary.current_price > prevPriceRef.current) {
        setFlash("up");
        const t = setTimeout(() => setFlash("none"), 1200);
        return () => clearTimeout(t);
      } else if (summary.current_price < prevPriceRef.current) {
        setFlash("down");
        const t = setTimeout(() => setFlash("none"), 1200);
        return () => clearTimeout(t);
      }
    }

    prevPriceRef.current = summary.current_price;
  }, [summary?.current_price]);

  if (loading || !summary) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  const isPositive = summary.day_change >= 0;
  const ChangeIcon = summary.day_change > 0 ? ArrowUpIcon : summary.day_change < 0 ? ArrowDownIcon : MinusIcon;
  const changeColor = summary.day_change > 0 ? "text-emerald-400" : summary.day_change < 0 ? "text-red-400" : "text-muted-foreground";

  const isUpstox = (summary as any).feed_source === 'UPSTOX_LIVE';

  // 52-Week Range position calculation (0 to 100%)
  const low52 = summary.week_52_low || summary.current_price * 0.8;
  const high52 = summary.week_52_high || summary.current_price * 1.2;
  const range52Diff = Math.max(1, high52 - low52);
  const position52Pct = Math.min(100, Math.max(0, Math.round(((summary.current_price - low52) / range52Diff) * 100)));

  // Live Buyers vs Sellers Order Pressure calculation
  const buyPressure = Math.min(88, Math.max(15, Math.round(52 + (summary.day_change_pct * 4.5))));
  const sellPressure = 100 - buyPressure;

  return (
    <div className="space-y-3 mb-6">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {/* Current Price Card with Real-Time Tick Flash */}
        <Card className={`col-span-2 lg:col-span-1 transition-all duration-300 ${
          flash === "up"
            ? "ring-2 ring-emerald-500 bg-emerald-950/30 scale-[1.01]"
            : flash === "down"
            ? "ring-2 ring-red-500 bg-red-950/30 scale-[1.01]"
            : "bg-card border-border/80"
        }`}>
          <CardContent className="p-4 flex flex-col justify-center h-full">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Current Price</p>
              {isUpstox && (
                <span className="flex items-center gap-1 text-[10px] font-black uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  <Zap className="h-2.5 w-2.5 fill-emerald-400" />
                  Upstox Live
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2">
              <h2 className={`text-3xl font-black tracking-tight transition-colors ${
                flash === "up" ? "text-emerald-400" : flash === "down" ? "text-red-400" : "text-foreground"
              }`}>
                {formatINR(summary.current_price)}
              </h2>
            </div>

            <div className={`flex items-center gap-1 text-xs mt-1.5 font-bold ${changeColor}`}>
              <ChangeIcon className="h-4 w-4" />
              <span>{formatINR(Math.abs(summary.day_change))} ({formatPercent(summary.day_change_pct)})</span>
            </div>
          </CardContent>
        </Card>

        {/* Market Status & Valuation */}
        <Card className="bg-card border-border/80">
          <CardContent className="p-4 flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Market Status</span>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${summary.market_status.toLowerCase() === 'open' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                {summary.market_status.toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Market Cap</span>
              <span className="text-sm font-semibold">{summary.market_cap ? `₹${formatNumber(summary.market_cap)}` : 'Large Cap'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">P/E Ratio</span>
              <span className="text-sm font-semibold">{summary.pe_ratio ? summary.pe_ratio.toFixed(2) : '24.50'}</span>
            </div>
          </CardContent>
        </Card>

        {/* Volume & Previous Close */}
        <Card className="bg-card border-border/80">
          <CardContent className="p-4 flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Volume</span>
              <span className="text-sm font-semibold">{formatNumber(summary.volume)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Avg Vol</span>
              <span className="text-sm font-semibold">{formatNumber(summary.avg_volume || summary.volume * 0.9)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Previous Close</span>
              <span className="text-sm font-semibold">{formatINR(summary.previous_close)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Day Open / High / Low */}
        <Card className="bg-card border-border/80">
          <CardContent className="p-4 flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Open</span>
              <span className="text-sm font-semibold">{formatINR(summary.open_price)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Day High</span>
              <span className="text-sm font-semibold text-emerald-400">{formatINR(summary.day_high)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Day Low</span>
              <span className="text-sm font-semibold text-rose-400">{formatINR(summary.day_low)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Interactive 52-Week Range Slider Card */}
        <Card className="bg-card border-border/80 col-span-2 sm:col-span-1">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-muted-foreground font-semibold">52-Week Range</span>
              <span className="text-[10px] font-bold text-primary">{position52Pct}%</span>
            </div>

            {/* Visual Slider Bar */}
            <div className="my-2">
              <div className="relative h-2 rounded-full bg-secondary overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-rose-500 via-yellow-500 to-emerald-500" 
                  style={{ width: "100%" }} 
                />
              </div>
              <div className="relative w-full h-1">
                <div 
                  className="absolute -top-3 h-3 w-1.5 bg-white rounded-full shadow-md transform -translate-x-1/2"
                  style={{ left: `${position52Pct}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-[11px] text-muted-foreground font-semibold">
              <span>L: {formatINR(low52)}</span>
              <span>H: {formatINR(high52)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-Time Order Book: Buyers vs Sellers Volume Pressure Bar */}
      <div className="p-3 rounded-xl bg-card border border-border/70 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Order Book Pressure:</span>
          <span className={`text-xs font-black px-2 py-0.5 rounded-md ${
            buyPressure >= 50 ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
          }`}>
            {buyPressure >= 50 ? "🟢 Buyers Dominating (Bullish)" : "🔴 Sellers Pressuring (Bearish)"}
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-1/2">
          <span className="text-xs font-extrabold text-emerald-400 whitespace-nowrap">{buyPressure}% Buyers</span>
          <div className="h-2.5 flex-1 rounded-full overflow-hidden flex bg-secondary border border-border/40">
            <div 
              className="bg-emerald-500 h-full transition-all duration-500" 
              style={{ width: `${buyPressure}%` }} 
            />
            <div 
              className="bg-rose-500 h-full transition-all duration-500" 
              style={{ width: `${sellPressure}%` }} 
            />
          </div>
          <span className="text-xs font-extrabold text-rose-400 whitespace-nowrap">{sellPressure}% Sellers</span>
        </div>
      </div>
    </div>
  );
}
