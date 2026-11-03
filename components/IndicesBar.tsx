'use client';

import { useEffect, useState, useRef } from 'react';
import { formatINR, formatPercent } from '@/lib/utils';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react';
import { api } from '@/lib/api';

interface IndexData {
  symbol: string;
  name: string;
  value: number;
  change: number;
  change_pct: number;
}

export function IndicesBar({ onSelectIndex }: { onSelectIndex?: (symbol: string) => void }) {
  const [indices, setIndices] = useState<IndexData[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem('stockprophet_indices');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return [];
  });
  
  const [loading, setLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem('stockprophet_indices');
        if (saved && JSON.parse(saved).length > 0) return false;
      } catch (e) {}
    }
    return true;
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getIndices()
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setIndices(data);
          try {
            sessionStorage.setItem('stockprophet_indices', JSON.stringify(data));
          } catch (e) {}
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const amount = 280;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -amount : amount,
        behavior: 'smooth',
      });
    }
  };

  if (loading) {
    return (
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-emerald-400">📊 Indices</h2>
        </div>
        <div className="flex gap-3 overflow-hidden">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="min-w-[200px] h-[88px] rounded-xl bg-card/50 border border-border/50 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-emerald-400">📊 Indices</h2>
        <span className="text-xs text-muted-foreground">Live market data</span>
      </div>

      <div className="relative group">
        {/* Left scroll button */}
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-card/90 border border-border/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-card"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scrollable indices row */}
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth pb-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {indices.map((idx) => {
            const isPositive = idx.change >= 0;
            return (
              <button
                key={idx.symbol}
                onClick={() => onSelectIndex?.(idx.symbol)}
                className={`min-w-[190px] flex-shrink-0 rounded-xl border p-4 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg cursor-pointer text-left ${
                  isPositive
                    ? 'bg-emerald-950/30 border-emerald-800/40 hover:border-emerald-600/60'
                    : 'bg-red-950/30 border-red-800/40 hover:border-red-600/60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-foreground">{idx.name}</span>
                  {isPositive ? (
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-400" />
                  )}
                </div>
                <div className="text-lg font-bold text-foreground">
                  {idx.value > 10000
                    ? idx.value.toLocaleString('en-IN', { maximumFractionDigits: 0 })
                    : formatINR(idx.value)}
                </div>
                <div className={`text-xs font-medium mt-1 ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                  {isPositive ? '+' : ''}{idx.change.toFixed(2)} ({formatPercent(idx.change_pct)})
                </div>
              </button>
            );
          })}
        </div>

        {/* Right scroll button */}
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-card/90 border border-border/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-card"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
