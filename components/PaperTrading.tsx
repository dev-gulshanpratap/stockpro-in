'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { formatINR, formatPercent } from '@/lib/utils';
import { Wallet, TrendingUp, TrendingDown, CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';

export interface PaperTrade {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  quantity: number;
  stopLoss: number;
  target1: number;
  target2: number;
  openedAt: string;
  status: 'OPEN' | 'CLOSED';
  closedAt?: string;
  exitPrice?: number;
  pnl?: number;
}

export function PaperTrading({
  currentTicker,
  currentPrice,
  onExecuteTradeFromTicket,
}: {
  currentTicker: string;
  currentPrice: number;
  onExecuteTradeFromTicket?: (handler: (trade: Omit<PaperTrade, 'id' | 'openedAt' | 'status'>) => void) => void;
}) {
  const [balance, setBalance] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('stockprophet_paper_balance');
      if (saved) return parseFloat(saved);
    }
    return 100000;
  });

  const [trades, setTrades] = useState<PaperTrade[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('stockprophet_paper_trades');
      if (saved) return JSON.parse(saved);
    }
    return [];
  });

  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('stockprophet_paper_balance', balance.toString());
      localStorage.setItem('stockprophet_paper_trades', JSON.stringify(trades));
    }
  }, [balance, trades]);

  const openTrades = trades.filter(t => t.status === 'OPEN');
  const closedTrades = trades.filter(t => t.status === 'CLOSED');

  // Calculate live unrealized P&L
  let investedCapital = 0;
  let unrealizedPnL = 0;

  for (const t of openTrades) {
    const tradeInvestment = t.entryPrice * t.quantity;
    investedCapital += tradeInvestment;

    const livePrice = t.symbol === currentTicker ? currentPrice : t.entryPrice;
    const diff = t.type === 'BUY' ? (livePrice - t.entryPrice) * t.quantity : (t.entryPrice - livePrice) * t.quantity;
    unrealizedPnL += diff;
  }

  const realizedPnL = closedTrades.reduce((acc, t) => acc + (t.pnl || 0), 0);
  const totalPnL = realizedPnL + unrealizedPnL;
  const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0).length;
  const winRate = closedTrades.length > 0 ? (winningTrades / closedTrades.length) * 100 : 0;

  const handleCloseTrade = (tradeId: string) => {
    setTrades(prev =>
      prev.map(t => {
        if (t.id !== tradeId) return t;
        const livePrice = t.symbol === currentTicker ? currentPrice : t.entryPrice;
        const pnl = t.type === 'BUY' ? (livePrice - t.entryPrice) * t.quantity : (t.entryPrice - livePrice) * t.quantity;
        const returnCapital = t.entryPrice * t.quantity + pnl;
        setBalance(b => Math.round((b + returnCapital) * 100) / 100);

        return {
          ...t,
          status: 'CLOSED',
          closedAt: new Date().toISOString(),
          exitPrice: livePrice,
          pnl: Math.round(pnl * 100) / 100,
        };
      })
    );
  };

  const handleReset = () => {
    if (confirm('Reset virtual portfolio balance back to ₹1,00,000?')) {
      setBalance(100000);
      setTrades([]);
    }
  };

  return (
    <div className="mb-8 p-5 rounded-2xl bg-gradient-to-br from-card via-card/95 to-secondary/30 border border-primary/20 shadow-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-border/40">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-lg tracking-tight">Virtual Trading Simulator</h3>
              <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold text-[10px]">
                LIVE PAPER TRADING
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">Practice risk-free trades with ₹1 Lakh virtual capital</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} className="h-8 text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground">
            <RotateCcw className="h-3.5 w-3.5" /> Reset ₹1L
          </Button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="p-3 rounded-xl bg-background/50 border border-border/40">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Available Cash</span>
          <span className="text-lg font-black text-foreground block font-mono mt-0.5">{formatINR(balance)}</span>
        </div>

        <div className="p-3 rounded-xl bg-background/50 border border-border/40">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Invested Capital</span>
          <span className="text-lg font-black text-foreground block font-mono mt-0.5">{formatINR(investedCapital)}</span>
        </div>

        <div className="p-3 rounded-xl bg-background/50 border border-border/40">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Net P&L (Total)</span>
          <span className={`text-lg font-black block font-mono mt-0.5 ${totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {totalPnL >= 0 ? '+' : ''}{formatINR(totalPnL)}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-background/50 border border-border/40">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Win Rate</span>
          <span className="text-lg font-black text-amber-400 block font-mono mt-0.5">
            {closedTrades.length > 0 ? `${winRate.toFixed(1)}%` : '--'}
          </span>
          <span className="text-[9px] text-muted-foreground">{closedTrades.length} Trades closed</span>
        </div>
      </div>

      {/* Open Positions */}
      <div>
        <h4 className="text-xs uppercase font-extrabold text-muted-foreground mb-2 tracking-wider flex items-center justify-between">
          <span>Active Open Trades ({openTrades.length})</span>
          <span className="text-[10px] lowercase text-primary font-normal">Auto-tracked with market prices</span>
        </h4>

        {openTrades.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-border/60 text-center">
            <p className="text-xs text-muted-foreground">
              Koi active paper trade nahi hai. Neeche <b>Trade Ticket</b> mein jaakar <b>&quot;Execute Paper Trade&quot;</b> button dabayein!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {openTrades.map(t => {
              const livePrice = t.symbol === currentTicker ? currentPrice : t.entryPrice;
              const pnl = t.type === 'BUY' ? (livePrice - t.entryPrice) * t.quantity : (t.entryPrice - livePrice) * t.quantity;
              const isProfit = pnl >= 0;

              return (
                <div key={t.id} className="p-3 rounded-xl bg-background/60 border border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Badge className={t.type === 'BUY' ? 'bg-emerald-500 text-black font-extrabold text-xs' : 'bg-red-500 text-white font-extrabold text-xs'}>
                      {t.type}
                    </Badge>
                    <div>
                      <span className="font-bold text-sm text-foreground">{t.symbol}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {t.quantity} Shares @ {formatINR(t.entryPrice)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground block">Target / SL</span>
                      <span className="text-xs font-mono font-bold text-foreground">
                        🎯 {formatINR(t.target1)} | 🛑 {formatINR(t.stopLoss)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground block">Unrealized P&L</span>
                      <span className={`text-sm font-black font-mono ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isProfit ? '+' : ''}{formatINR(pnl)}
                      </span>
                    </div>

                    <Button size="sm" variant="destructive" onClick={() => handleCloseTrade(t.id)} className="h-7 text-xs font-bold px-2.5">
                      Exit
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
