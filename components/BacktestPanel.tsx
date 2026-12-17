'use client';
import { useState } from 'react';
import { istDate } from '@/lib/sessions';
const day = (s: string) => istDate(Date.parse(s));
function saveCsv(rows: (string | number)[][], file: string) {
  const url = URL.createObjectURL(
    new Blob([rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
import { Spark } from './IndicesBar';
import { BacktestResult } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Loader2, History, TrendingUp, TrendingDown } from 'lucide-react';
import { formatPercent } from '@/lib/utils';

interface BacktestPanelProps {
  backtest: BacktestResult | null;
  loading: boolean;
  onRun: (cost: number) => void;
}

export function BacktestPanel({ backtest, loading, onRun }: BacktestPanelProps) {
  const [cost, setCost] = useState(() => String(backtest?.cost_bps ?? 0));
  const controls = (
    <div className="flex flex-wrap gap-3 items-end">
      <label className="text-xs text-muted-foreground">
        Cost per side (bps)
        <input
          type="number"
          min="0"
          max="500"
          step="any"
          value={cost}
          className="block mt-1 w-28 rounded-lg bg-secondary p-2 text-foreground"
          onChange={(e) => setCost(e.target.value)}
        />
      </label>
      <Button
        disabled={!cost || !Number.isFinite(+cost) || +cost < 0 || +cost > 500}
        onClick={() => onRun(+cost)}
        size="sm"
      >
        Run backtest
      </Button>
    </div>
  );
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
            <p className="text-xs text-muted-foreground mb-4 max-w-[250px]">
              Test MACD crossovers on one year of daily bars. Include estimated costs and slippage per fill.
              10 bps = 0.10%.
            </p>
          </div>
          {controls}
        </div>
      </Card>
    );
  }

  const outperforming = backtest.strategy_return_pct > backtest.buyhold_return_pct;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="h-4 w-4" /> Backtest Results (1Y)
        </CardTitle>
        <CardDescription>
          MACD crossovers vs buy &amp; hold · {backtest.cost_bps} bps per side
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative h-40 rounded-xl bg-secondary/30 gain">
          <Spark data={backtest.equity.map((e) => e.value)} />
          <small className="absolute top-2 left-3 text-muted-foreground">Account value · daily</small>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted/50 rounded-lg border">
            <p className="text-xs text-muted-foreground mb-1">Strategy Return</p>
            <p
              className={`text-xl font-bold ${backtest.strategy_return_pct >= 0 ? 'text-green-500' : 'text-red-500'}`}
            >
              {formatPercent(backtest.strategy_return_pct)}
            </p>
          </div>
          <div className="p-3 bg-muted/50 rounded-lg border">
            <p className="text-xs text-muted-foreground mb-1">Buy & Hold Return</p>
            <p
              className={`text-xl font-bold ${backtest.buyhold_return_pct >= 0 ? 'text-green-500' : 'text-red-500'}`}
            >
              {formatPercent(backtest.buyhold_return_pct)}
            </p>
          </div>
        </div>

        {backtest.strategy_return_pct === backtest.buyhold_return_pct ? (
          <p>Returns matched.</p>
        ) : outperforming ? (
          <div className="bg-green-500/10 text-green-500 p-2 rounded text-xs flex items-center gap-2 border border-green-500/20">
            <TrendingUp className="h-4 w-4" /> Strategy outperformed Buy & Hold
          </div>
        ) : (
          <div className="bg-yellow-500/10 text-yellow-500 p-2 rounded text-xs flex items-center gap-2 border border-yellow-500/20">
            <TrendingDown className="h-4 w-4" /> Strategy underperformed Buy & Hold
          </div>
        )}

        <div className="space-y-2 pt-2 border-t">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Win Rate</span>
            <span className="font-medium">
              {backtest.total_trades > 0
                ? ((backtest.winning_trades / backtest.total_trades) * 100).toFixed(1) + '%'
                : '—'}
            </span>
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
            <span className="font-medium">{backtest.sharpe_ratio?.toFixed(2) ?? '—'}</span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {day(backtest.equity[0].date)} to {day(backtest.equity.at(-1)!.date)} IST · ₹1 lakh initial cash.
          Long only, next open fills, final close exit. Daily equity drawdown. Sharpe uses 252 sessions and a
          zero risk-free rate. This test measures the MACD strategy only.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              saveCsv(
                [['date_ist', 'equity'], ...backtest.equity.map((x) => [day(x.date), x.value])],
                'equity.csv',
              )
            }
          >
            Equity CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              saveCsv(
                [
                  ['date_ist', 'side', 'price', 'shares', 'net_profit'],
                  ...backtest.trades.map((x) => [day(x.date), x.type, x.price, x.shares, x.profit ?? '']),
                ],
                'trades.csv',
              )
            }
          >
            Trades CSV
          </Button>
        </div>
        {String(backtest.cost_bps) !== cost && (
          <p role="status" className="text-xs text-amber-300">
            Results and exports still use {backtest.cost_bps} bps. Run again to apply the new cost.
          </p>
        )}
        {controls}
      </CardContent>
    </Card>
  );
}
