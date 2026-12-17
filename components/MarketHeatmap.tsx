'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { LayoutGrid, TrendingUp, TrendingDown, Layers, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { formatINR, formatPercent } from '@/lib/utils';

import { universe } from '@/lib/radar';
import type { StockSummary } from '@/lib/types';

interface MarketHeatmapProps {
  quotes: StockSummary[];
  onSelectStock: (symbol: string) => void;
}

export function MarketHeatmap({ onSelectStock, quotes }: MarketHeatmapProps) {
  const [activeSector, setActiveSector] = useState<string>('All');

  const sectors = ['All', 'Banking', 'IT', 'Energy', 'Auto', 'FMCG', 'Pharma', 'Metals'];

  const BENCHMARK_STOCKS = universe.flatMap((s) => {
    const q = quotes.find((item) => item.symbol === s.symbol);
    return q ? [{ ...s, price: q.current_price, changePct: q.day_change_pct, source: q.feed_source }] : [];
  });
  const filteredStocks =
    activeSector === 'All' ? BENCHMARK_STOCKS : BENCHMARK_STOCKS.filter((s) => s.sector === activeSector);

  const getHeatmapColor = (changePct: number) => {
    if (changePct >= 2.5)
      return 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/60 shadow-emerald-500/10';
    if (changePct >= 0.7)
      return 'bg-emerald-700/80 hover:bg-emerald-600 text-emerald-100 border-emerald-500/40';
    if (changePct >= -0.7) return 'bg-secondary/70 hover:bg-secondary text-foreground border-border/60';
    if (changePct >= -2.5) return 'bg-rose-700/80 hover:bg-rose-600 text-rose-100 border-rose-500/40';
    return 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400/60 shadow-rose-500/10';
  };

  return (
    <Card className="bg-card border-border/80 rounded-2xl shadow-sm mb-6 overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50 bg-secondary/20">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black uppercase">Sector heatmap</CardTitle>
              <CardDescription className="text-xs">
                Day change · Select a stock to open its chart
              </CardDescription>
            </div>
          </div>

          {/* Sector Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full lg:w-auto">
            {sectors.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSector(sec)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  activeSector === sec
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5">
        {/* Heatmap Legend */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground mb-4 pb-3 border-b border-border/40">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-rose-600"></span>
            <span>&lt; -2.5%</span>
            <span className="h-2.5 w-2.5 rounded bg-rose-700/80 ml-1"></span>
            <span>-0.7% to -2.5%</span>
            <span className="h-2.5 w-2.5 rounded bg-secondary/80 ml-1"></span>
            <span>Neutral</span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-700/80 ml-1"></span>
            <span>+0.7% to +2.5%</span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-600 ml-1"></span>
            <span>&gt; +2.5%</span>
          </div>

          <span className="text-[10px] font-semibold text-muted-foreground hidden md:inline">
            Showing {filteredStocks.length} Stocks
          </span>
        </div>

        {/* Dynamic Responsive Treemap Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {!filteredStocks.length && (
            <p className="col-span-full text-sm text-muted-foreground">
              No quotes available for this sector.
            </p>
          )}
          {filteredStocks.map((stock) => {
            const isPositive = stock.changePct >= 0;
            const colorClass = getHeatmapColor(stock.changePct);
            const isHeavyweight = stock.marketCapRank >= 4;

            return (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => onSelectStock(stock.symbol)}
                className={`p-3 rounded-xl border text-left transition-all duration-200 transform hover:scale-[1.03] active:scale-[0.98] shadow-sm flex flex-col justify-between ${
                  isHeavyweight ? 'col-span-1 md:col-span-2 min-h-[90px]' : 'min-h-[85px]'
                } ${colorClass}`}
              >
                <div className="flex flex-wrap items-start justify-between w-full">
                  <div>
                    <span className="text-xs font-black block tracking-tight">
                      {stock.symbol.replace('.NS', '')}
                    </span>
                    <span className="text-[10px] opacity-80 block truncate max-w-[110px]">
                      {stock.name}
                    </span>
                  </div>

                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-black/25 flex items-center gap-0.5">
                    {isPositive ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {stock.changePct >= 0 ? '+' : ''}
                    {stock.changePct.toFixed(2)}%
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-baseline justify-between w-full">
                  <span className="text-xs font-bold opacity-90">{formatINR(stock.price)}</span>
                  <span className="text-[9px] uppercase font-bold tracking-wider opacity-70">
                    {stock.sector} · {stock.source}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
