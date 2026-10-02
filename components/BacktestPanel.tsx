"use client";

import { BacktestResult } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Loader2, History, TrendingUp, AlertTriangle } from "lucide-react";
import { formatPercent } from "@/lib/utils";

interface BacktestPanelProps {
  backtest: BacktestResult | null;
  loading: boolean;
  onRun: () => void;
}

export function BacktestPanel({ backtest, loading, onRun }: BacktestPanelProps) {
  if (loading) {
    return (
      <Card className="h-full flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Running historical simulation...</p>
        </div>
      </Card>
    );
  }

  if (!backtest) {
    return (
      <Card className="h-full flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <History className="h-12 w-12 text-muted-foreground opacity-50" />
          <div>
            <h3 className="font-semibold mb-1">Strategy Backtest</h3>
            <p className="text-xs text-muted-foreground mb-4 max-w-[250px]">Simulate the AI strategy on historical data to evaluate performance.</p>
          </div>
          <Button onClick={onRun} variant="outline" size="sm">Run Backtest</Button>
        </div>
      </Card>
    );
  }

  const outperforming = backtest.strategy_return_pct > backtest.buyhold_return_pct;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2"><History className="h-4 w-4"/> Backtest Results (1Y)</CardTitle>
        <CardDescription>AI Strategy vs Buy & Hold</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted/50 rounded-lg border">
            <p className="text-xs text-muted-foreground mb-1">Strategy Return</p>
            <p className={`text-xl font-bold ${backtest.strategy_return_pct >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {formatPercent(backtest.strategy_return_pct)}
            </p>
          </div>
          <div className="p-3 bg-muted/50 rounded-lg border">
            <p className="text-xs text-muted-foreground mb-1">Buy & Hold Return</p>
            <p className={`text-xl font-bold ${backtest.buyhold_return_pct >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {formatPercent(backtest.buyhold_return_pct)}
            </p>
          </div>
        </div>

        {outperforming ? (
          <div className="bg-green-500/10 text-green-500 p-2 rounded text-xs flex items-center gap-2 border border-green-500/20">
            <TrendingUp className="h-4 w-4" /> Strategy outperformed Buy & Hold
          </div>
        ) : (
          <div className="bg-yellow-500/10 text-yellow-500 p-2 rounded text-xs flex items-center gap-2 border border-yellow-500/20">
            <AlertTriangle className="h-4 w-4" /> Strategy underperformed Buy & Hold
          </div>
        )}

        <div className="space-y-2 pt-2 border-t">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Win Rate</span>
            <span className="font-medium">{backtest.total_trades > 0 ? ((backtest.winning_trades / backtest.total_trades) * 100).toFixed(1) : 0}%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total Trades</span>
            <span className="font-medium">{backtest.total_trades}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Max Drawdown</span>
            <span className="font-medium text-red-400">{backtest.max_drawdown_pct.toFixed(2)}%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Sharpe Ratio</span>
            <span className="font-medium">{backtest.sharpe_ratio.toFixed(2)}</span>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
