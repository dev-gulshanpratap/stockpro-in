'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Star,
  CandlestickChart,
  ScanLine,
  BrainCircuit,
  Wallet,
  Compass,
  Pause,
  Play,
  RefreshCcw,
} from 'lucide-react';
import { IndicesBar } from '@/components/IndicesBar';
import { OptionInsights } from '@/components/OptionInsights';
import { PaperTrading } from '@/components/PaperTrading';
import { StockExplorer } from '@/components/StockExplorer';
import { StockSearch } from '@/components/StockSearch';
import { StatsCards } from '@/components/StatsCards';
import { TradingViewChart } from '@/components/TradingViewChart';
import { TradeTicket } from '@/components/TradeTicket';
import { BeginnerVerdict } from '@/components/BeginnerVerdict';
import dynamic from 'next/dynamic';
import { SentimentPanel } from '@/components/SentimentPanel';
import { BacktestPanel } from '@/components/BacktestPanel';
import { TechnicalGauge } from '@/components/TechnicalGauge';
import { Radar } from '@/components/Radar';
import { PriceAlerts } from '@/components/PriceAlerts';
import { TradeReportModal } from '@/components/TradeReportModal';
import { useStockData } from '@/hooks/use-stock-data';
import { api } from '@/lib/api';
import { formatINR, formatPercent } from '@/lib/utils';
import { ist } from '@/lib/quote';
import { expired } from '@/lib/paper';
import type { PredictionResponse, SentimentResponse, BacktestResult } from '@/lib/types';

const PredictionPanel = dynamic(
  () => import('@/components/PredictionPanel').then((m) => m.PredictionPanel),
  {
    loading: () => (
      <div className="panel" role="status">
        Loading forecast tools…
      </div>
    ),
  },
);
const tabs = [
  ['terminal', 'Terminal', CandlestickChart],
  ['forecast', 'Forecast', BrainCircuit],
  ['radar', 'Radar', ScanLine],
  ['paper', 'Paper trades', Wallet],
  ['research', 'F&O & research', Compass],
] as const;
type Tab = (typeof tabs)[number][0];
const quick = ['RELIANCE', 'HDFCBANK', 'TCS', 'INFY', 'ICICIBANK', 'SBIN', 'TMPV', 'ITC'];
const defaultList = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'TMPV.NS', 'HAL.NS', 'IRFC.NS'];

function useResult<T>(key: string) {
  const [state, set] = useState<{ key: string; value: T | null; loading: boolean; error: boolean }>({
    key,
    value: null,
    loading: false,
    error: false,
  });
  const sequence = useRef(0);
  useEffect(() => {
    sequence.current++;
    set({ key, value: null, loading: false, error: false });
  }, [key]);
  const run = async (fn: () => Promise<T>) => {
    const id = ++sequence.current;
    set({ key, value: null, loading: true, error: false });
    try {
      const value = await fn();
      if (sequence.current === id) set({ key, value, loading: false, error: false });
    } catch {
      if (sequence.current === id) set({ key, value: null, loading: false, error: true });
    }
  };
  return { ...state, value: state.key === key ? state.value : null, run };
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('terminal');
  const [ticker, setTicker] = useState('RELIANCE.NS');
  const [period, setPeriod] = useState('1y');
  const [interval, setInterval] = useState('1d');
  const [auto, setAuto] = useState(true);
  const [watch, setWatch] = useState(defaultList);
  const [minutes, setMinutes] = useState(15);
  const forecast = useResult<PredictionResponse>(ticker + '-' + minutes);
  const news = useResult<SentimentResponse>(ticker);
  const test = useResult<BacktestResult>(ticker);
  const {
    summary: q,
    history,
    indicators,
    loading,
    error,
    chartError,
    status,
    now,
    reload,
  } = useStockData(ticker, period, interval, auto);
  const p = forecast.value;
  const selected = (symbol: string) => {
    setTicker(symbol);
    setTab('terminal');
  };
  const switchPeriod = (next: string) => {
    setPeriod(next);
    setInterval(['1d', '5d'].includes(next) ? '5m' : next === '1mo' ? '1h' : '1d');
  };
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('stockprophet_watchlist') || 'null');
      if (Array.isArray(saved) && saved.every((s) => typeof s === 'string'))
        setWatch(
          Array.from(
            new Set(
              saved.map((s) => (s === 'ZOMATO.NS' ? 'ETERNAL.NS' : s === 'TATAMOTORS.NS' ? 'TMPV.NS' : s)),
            ),
          ),
        );
    } catch {}
  }, []);
  function toggle(symbol: string) {
    const next = watch.includes(symbol) ? watch.filter((t) => t !== symbol) : [...watch, symbol];
    setWatch(next);
    try {
      localStorage.setItem('stockprophet_watchlist', JSON.stringify(next));
    } catch {}
  }
  return (
    <>
      <header className="flex flex-wrap gap-2 sm:gap-3 items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="p-1.5 sm:p-2.5 rounded-xl bg-teal-400/10 text-teal-300 border border-teal-400/30">
            <Activity />
          </span>
          <div>
            <h1 className="text-base sm:text-xl font-bold tracking-tight">StockProphet India</h1>
            <p className="hidden sm:block text-xs text-muted-foreground">
              Market research &amp; paper trading
            </p>
          </div>
        </div>
        <StockSearch onSelect={selected} />
        <button
          className="text-xs rounded-full border px-2 sm:px-3 py-2 flex items-center gap-1 sm:gap-2"
          aria-label={auto ? 'Auto refresh · 3s' : 'Paused · Resume'}
          aria-pressed={auto}
          onClick={() => setAuto(!auto)}
        >
          {auto ? <Pause size={14} /> : <Play size={14} />}{' '}
          <span className="sm:hidden">{auto ? '3s' : 'Resume'}</span>
          <span className="hidden sm:inline">{auto ? 'Auto refresh · 3s' : 'Paused · Resume'}</span>
        </button>
      </header>
      <IndicesBar onSelectIndex={setTicker} enabled={auto} summary={q} />
      <nav aria-label="Workspace" className="grid grid-cols-5 gap-1 p-1 bg-secondary/60 border rounded-xl">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={
              'flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-lg px-0.5 py-2 sm:py-2.5 font-semibold text-[11px] sm:text-sm leading-tight ' +
              (tab === id ? 'bg-teal-300 text-slate-950' : 'text-slate-300 hover:bg-secondary')
            }
          >
            <Icon size={16} />
            <span className="sm:hidden" aria-hidden>
              {id === 'research' ? 'Research' : id === 'paper' ? 'Paper' : label}
            </span>
            <span className="sr-only sm:not-sr-only">{label}</span>
          </button>
        ))}
      </nav>
      <div className="flex gap-2 overflow-x-auto pb-0.5">
        {quick.map((name) => (
          <button
            type="button"
            key={name}
            onClick={() => setTicker(name + '.NS')}
            className={
              'text-xs border rounded-full px-3 py-1.5 ' +
              (ticker === name + '.NS'
                ? 'border-teal-300 text-teal-200'
                : 'text-muted-foreground hover:text-foreground')
            }
          >
            {name}
          </button>
        ))}
      </div>
      <div className="panel flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0">
          <div className="flex gap-2 items-center">
            <h2 className="text-xl font-bold break-all">{ticker}</h2>
            <button
              title="Toggle watchlist"
              aria-label="Toggle watchlist"
              aria-pressed={watch.includes(ticker)}
              onClick={() => toggle(ticker)}
            >
              <Star
                className={watch.includes(ticker) ? 'text-amber-300 fill-amber-300' : 'text-slate-400'}
                size={18}
              />
            </button>
          </div>
          <p className="text-sm text-muted-foreground">{q?.name || 'Selected instrument'}</p>
        </div>
        <div>
          <p className="text-lg sm:text-2xl font-semibold tabular-nums tracking-tight">
            {q ? formatINR(q.current_price) : '—'}
          </p>
          {q && (
            <p
              className={
                'tabular-nums text-sm ' + (q.day_change >= 0 ? 'text-emerald-400' : 'text-rose-400')
              }
            >
              {q.day_change >= 0 ? '+' : ''}
              {formatINR(q.day_change)} ({formatPercent(q.day_change_pct)})
            </p>
          )}
        </div>
        <div className="text-xs space-y-0.5 sm:space-y-1">
          <b className={status === 'Live' ? 'text-emerald-300' : 'text-amber-200'}>
            {q?.feed_source && q.feed_source + ' · '}
            {status}
          </b>
          <p className="text-muted-foreground">
            <span className="hidden sm:inline">Last trade · </span>
            {ist(q?.traded_at)}
          </p>
          <p className="hidden sm:block text-muted-foreground">
            Regular session · {q?.market_status || '—'} (estimated)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TradeReportModal key={ticker} summary={q} prediction={p} />
          {tab !== 'forecast' && (
            <button
              className="rounded-lg border px-3 py-2 text-xs text-teal-200"
              onClick={() => setTab('forecast')}
            >
              Forecast →
            </button>
          )}
        </div>
      </div>
      {(error || chartError || q?.stale) && (
        <div role="alert" className="flex items-center gap-3 text-sm text-amber-200">
          {error ? 'Quote refresh failed.' : q?.stale ? 'Cached quote.' : 'Chart data is unavailable.'}
          <button disabled={!auto} onClick={reload} className="flex items-center gap-1 underline">
            <RefreshCcw size={14} />
            {auto ? 'Retry' : 'Resume refresh first'}
          </button>
        </div>
      )}
      {tab === 'terminal' && (
        <section className="space-y-4">
          <TradingViewChart
            key={ticker + period + interval}
            bars={history?.bars || []}
            indicators={indicators?.data || []}
            loading={loading}
            period={period}
            interval={interval}
            onPeriodChange={switchPeriod}
            onIntervalChange={setInterval}
            currentPrice={q?.current_price}
            dayChange={q?.day_change}
            dayChangePct={q?.day_change_pct}
            feedLabel={status}
          />
          <StatsCards summary={q} loading={loading} />
          <TechnicalGauge key={ticker} symbol={ticker} enabled={auto} />
          {q && (
            <PriceAlerts
              key={ticker}
              symbol={ticker}
              currentPrice={q.current_price}
              active={status === 'Live'}
            />
          )}
        </section>
      )}
      {tab === 'forecast' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-lg">Forecast horizon</h2>
            <div className="flex flex-wrap gap-1">
              {[5, 10, 15, 30, 60, 120].map((m) => (
                <button
                  key={m}
                  aria-pressed={m === minutes}
                  onClick={() => setMinutes(m)}
                  className={
                    'text-sm px-3 py-2 rounded-lg ' +
                    (m === minutes ? 'bg-teal-300 text-slate-950' : 'bg-secondary')
                  }
                >
                  {m < 60 ? m + 'm' : m / 60 + 'h'}
                </button>
              ))}
            </div>
          </div>
          {forecast.error && (
            <p role="alert">Unable to calculate this forecast. Check the intraday data and try again.</p>
          )}
          {p && <BeginnerVerdict prediction={p} expired={expired(p, now)} />}
          <PredictionPanel
            prediction={p}
            loading={forecast.loading}
            horizonMinutes={minutes}
            onGenerate={() =>
              forecast.run(async () => {
                const result = await api.getPrediction(ticker, minutes);
                if (result.symbol !== ticker || result.horizon_minutes !== minutes)
                  throw Error('Forecast mismatch');
                return result;
              })
            }
          />
          {p && (
            <TradeTicket
              key={p.generated_at}
              prediction={p}
              summary={q}
              now={now}
              status={status}
              onOpen={() => setTab('paper')}
            />
          )}
        </section>
      )}
      {tab === 'radar' && (
        <section className="space-y-4">
          <Radar summary={q} onSelect={selected} enabled={auto} />
          <StockExplorer
            currentTicker={ticker}
            onSelectStock={selected}
            watchlist={watch}
            onToggleWatchlist={toggle}
          />
        </section>
      )}
      {tab === 'paper' && (
        <PaperTrading
          summary={q}
          status={status}
          onSelect={setTicker}
          onForecast={() => setTab('forecast')}
        />
      )}
      {tab === 'research' && (
        <section className="space-y-4">
          <OptionInsights />
          {(news.error || test.error) && <p role="alert">Data unavailable for {ticker}. Please retry.</p>}
          <div className="grid lg:grid-cols-2 gap-4">
            <SentimentPanel
              sentiment={news.value}
              loading={news.loading}
              onAnalyze={() => news.run(() => api.getSentiment(ticker))}
            />
            <BacktestPanel
              key={ticker}
              backtest={test.value}
              loading={test.loading}
              onRun={(cost) => test.run(() => api.runBacktest(ticker, cost))}
            />
          </div>
        </section>
      )}
      <footer className="border-t pt-4 text-xs leading-5 text-muted-foreground">
        Educational simulations only. Quotes can be delayed. Session estimates follow regular weekday hours
        in IST and may exclude exchange holidays or special sessions. Paper orders do not reach a broker.
      </footer>
    </>
  );
}
