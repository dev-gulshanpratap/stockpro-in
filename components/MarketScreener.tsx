'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { formatINR, formatPercent } from '@/lib/utils';
import { TrendingUp, TrendingDown, Zap, Target, RefreshCw } from 'lucide-react';

interface ScreenerItem {
  symbol: string;
  name: string;
  price: number;
  change?: number;
  change_pct: number;
  high52?: number;
  volume?: number;
}

interface ScreenerData {
  gainers: ScreenerItem[];
  losers: ScreenerItem[];
  breakouts: ScreenerItem[];
  volumeShockers: ScreenerItem[];
}

export function MarketScreener({ onSelectStock }: { onSelectStock: (symbol: string) => void }) {
  const [activeTab, setActiveTab] = useState<'gainers' | 'losers' | 'breakouts' | 'volume'>('gainers');
  const [data, setData] = useState<ScreenerData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchScreeners = async () => {
    try {
      const res = await fetch('/api/screeners');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error('Failed to load screeners', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScreeners();
  }, []);

  const getList = (): ScreenerItem[] => {
    if (!data) return [];
    if (activeTab === 'gainers') return data.gainers || [];
    if (activeTab === 'losers') return data.losers || [];
    if (activeTab === 'breakouts') return data.breakouts || [];
    return data.volumeShockers || [];
  };

  const list = getList();

  return (
    <div className="mb-6 bg-card/60 backdrop-blur border border-border/70 rounded-2xl p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-amber-400" />
          <h3 className="font-bold text-base tracking-tight text-foreground">Market Screeners & Radar</h3>
          <span className="text-xs text-muted-foreground hidden md:inline">• Real-time NSE Scanner</span>
        </div>

        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-secondary/50 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('gainers')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'gainers' ? 'bg-emerald-500 text-black shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🔥 Top Gainers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('losers')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'losers' ? 'bg-red-500 text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🔻 Top Losers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('breakouts')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'breakouts' ? 'bg-sky-500 text-black shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            🚀 52W High Breakouts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('volume')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              activeTab === 'volume' ? 'bg-purple-500 text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            ⚡ Volume Shockers
          </button>
        </div>
      </div>

      {/* Stocks Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-20 rounded-xl bg-secondary/40 animate-pulse border border-border/40" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">Scanner loading latest NSE feed...</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {list.map(stock => {
            const isPositive = stock.change_pct >= 0;
            return (
              <div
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
                        isPositive ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' : 'text-red-400 border-red-500/40 bg-red-500/10'
                      }`}
                    >
                      {isPositive ? '+' : ''}{stock.change_pct.toFixed(2)}%
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate mt-0.5">{stock.name}</p>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-xs font-mono font-bold text-foreground">{formatINR(stock.price)}</span>
                  {activeTab === 'breakouts' && stock.high52 && (
                    <span className="text-[9px] text-sky-400 font-mono">52W: {formatINR(stock.high52)}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
