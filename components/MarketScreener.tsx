'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { formatINR, formatPercent } from '@/lib/utils';
import { TrendingUp, TrendingDown, Zap, Target, RefreshCw } from 'lucide-react';

import { rankings } from '@/lib/radar';
import type { StockSummary } from '@/lib/types';
export function MarketScreener({
  onSelectStock,
  quotes,
}: {
  onSelectStock: (s: string) => void;
  quotes: StockSummary[];
}) {
  const [activeTab, setActiveTab] = useState<'gainers' | 'losers' | 'breakouts' | 'volume'>('gainers');
  const list = rankings(quotes)[activeTab === 'volume' ? 'volumeShockers' : activeTab];

  return (
    <div className="mb-6 bg-card/60 backdrop-blur border border-border/70 rounded-2xl p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-amber-400" />
          <h3 className="font-bold text-base tracking-tight text-foreground">Market Screeners & Radar</h3>
          <span className="text-xs text-muted-foreground hidden md:inline">
            • Same snapshot as the heatmap
          </span>
        </div>

        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-secondary/50 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('gainers')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'gainers'
                ? 'bg-emerald-500 text-black shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🔥 Top Gainers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('losers')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'losers'
                ? 'bg-red-500 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🔻 Top Losers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('breakouts')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'breakouts'
                ? 'bg-sky-500 text-black shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🚀 Within 3% of 52W High
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('volume')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'volume'
                ? 'bg-purple-500 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            ⚡ Top Volume
          </button>
        </div>
      </div>

      {/* Stocks Cards Grid */}
      {list.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4">No matching stocks in this snapshot.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {list.map((stock) => {
            const isPositive = stock.change_pct >= 0;
            return (
              <button
                type="button"
                key={stock.symbol}
                onClick={() => onSelectStock(stock.symbol)}
                className="cursor-pointer group p-3 rounded-xl bg-background/50 hover:bg-secondary/60 border border-border/50 hover:border-primary/50 transition-all hover:scale-[1.02] shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs group-hover:text-primary transition-colors truncate max-w-[85px]">
                      {stock.symbol.replace('.NS', '').replace('.BO', '')}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-bold px-1 py-0 h-4 ${
                        isPositive
                          ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
                          : 'text-red-400 border-red-500/40 bg-red-500/10'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {stock.change_pct.toFixed(2)}%
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate mt-0.5">{stock.name}</p>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-xs font-mono font-bold text-foreground">
                    {formatINR(stock.price)}
                  </span>
                  {activeTab === 'breakouts' && stock.high52 && (
                    <span className="text-[9px] text-sky-400 font-mono">
                      52W: {formatINR(stock.high52)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
