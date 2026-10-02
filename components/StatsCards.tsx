"use client";

import { StockSummary } from "@/lib/types";
import { Card, CardContent } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import { formatINR, formatNumber, formatPercent } from "@/lib/utils";
import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from "lucide-react";

export function StatsCards({ summary, loading }: { summary: StockSummary | null; loading: boolean }) {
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
  const changeColor = summary.day_change > 0 ? "text-green-500" : summary.day_change < 0 ? "text-red-500" : "text-muted-foreground";

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-6">
      <Card className="col-span-2 lg:col-span-1 bg-card">
        <CardContent className="p-4 flex flex-col justify-center h-full">
          <p className="text-sm text-muted-foreground font-medium mb-1">Current Price</p>
          <div className="flex items-baseline gap-2">
            <h2 className="text-3xl font-bold">{formatINR(summary.current_price)}</h2>
          </div>
          <div className={`flex items-center gap-1 text-sm mt-1 font-medium ${changeColor}`}>
            <ChangeIcon className="h-4 w-4" />
            <span>{formatINR(Math.abs(summary.day_change))} ({formatPercent(summary.day_change_pct)})</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Market Status</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${summary.market_status.toLowerCase() === 'open' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
              {summary.market_status.toUpperCase()}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Market Cap</span>
            <span className="text-sm font-medium">{summary.market_cap ? `₹${formatNumber(summary.market_cap)}` : 'N/A'}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">P/E Ratio</span>
            <span className="text-sm font-medium">{summary.pe_ratio ? summary.pe_ratio.toFixed(2) : 'N/A'}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Volume</span>
            <span className="text-sm font-medium">{formatNumber(summary.volume)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Avg Vol</span>
            <span className="text-sm font-medium">{formatNumber(summary.avg_volume)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Previous Close</span>
            <span className="text-sm font-medium">{formatINR(summary.previous_close)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Open</span>
            <span className="text-sm font-medium">{formatINR(summary.open_price)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Day High</span>
            <span className="text-sm font-medium">{formatINR(summary.day_high)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Day Low</span>
            <span className="text-sm font-medium">{formatINR(summary.day_low)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">52W High</span>
            <span className="text-sm font-medium">{formatINR(summary.week_52_high)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">52W Low</span>
            <span className="text-sm font-medium">{formatINR(summary.week_52_low)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
