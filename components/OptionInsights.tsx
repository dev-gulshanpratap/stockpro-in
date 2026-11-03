'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { formatINR } from '@/lib/utils';
import { Layers, ShieldAlert, ArrowUpRight, ArrowDownRight, Compass } from 'lucide-react';

interface IndexOptionData {
  symbol: string;
  current_price: number;
  atm_strike: number;
  max_pain: number;
  pcr: number;
  sentiment: string;
  support_strike: number;
  resistance_strike: number;
}

export function OptionInsights() {
  const [data, setData] = useState<{ nifty: IndexOptionData; banknifty: IndexOptionData } | null>(null);

  useEffect(() => {
    fetch('/api/options')
      .then(res => res.json())
      .then(d => setData(d))
      .catch(e => console.error('Failed to load options insights', e));
  }, []);

  if (!data || !data.nifty || !data.banknifty) {
    return null;
  }

  return (
    <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
      {[data.nifty, data.banknifty].map(item => {
        const isBullish = item.pcr >= 1.0;
        return (
          <div
            key={item.symbol}
            className="p-4 rounded-2xl bg-gradient-to-br from-card via-card/90 to-secondary/30 border border-border/70 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-border/40">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-primary" />
                <span className="font-bold text-sm tracking-tight">{item.symbol} Options & PCR</span>
              </div>
              <Badge
                className={`text-[11px] font-bold uppercase px-2 py-0.5 ${
                  isBullish ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}
              >
                {item.sentiment}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2 rounded-xl bg-background/50 border border-border/30">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Put-Call Ratio (PCR)</span>
                <span className={`text-lg font-black block mt-0.5 font-mono ${isBullish ? 'text-emerald-400' : 'text-red-400'}`}>
                  {item.pcr.toFixed(2)}
                </span>
                <span className="text-[9px] text-muted-foreground block">
                  {item.pcr >= 1.2 ? 'Heavy Put Writing (Strong Base)' : item.pcr <= 0.8 ? 'Heavy Call Writing (Resistance)' : 'Balanced'}
                </span>
              </div>

              <div className="p-2 rounded-xl bg-background/50 border border-border/30">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Max Pain Level</span>
                <span className="text-lg font-black text-amber-400 block mt-0.5 font-mono">
                  {item.max_pain.toLocaleString('en-IN')}
                </span>
                <span className="text-[9px] text-muted-foreground block">Target Strike on Expiry</span>
              </div>

              <div className="p-2 rounded-xl bg-background/50 border border-border/30">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Key Option Range</span>
                <span className="text-xs font-bold text-foreground block mt-1 font-mono">
                  {item.support_strike} - {item.resistance_strike}
                </span>
                <span className="text-[9px] text-muted-foreground block">Major OI Support/Resistance</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
