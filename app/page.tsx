'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Sparkles,
  Settings2,
  Bell,
  X,
  Clock3,
  ArrowUpRight,
  ArrowDownRight,
  Globe2,
  BarChart3,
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
import { useDeviceAlerts } from '@/components/useDeviceAlerts';
import { BackgroundAlerts } from '@/components/BackgroundAlerts';
import { useInstall } from '@/components/InstallApp';
import { useCloud } from '@/hooks/use-cloud';
import { CloudAccount } from '@/components/CloudAccount';
import { Backups } from '@/components/Backups';
import { Avatar, WatchCard, Study } from '@/components/Desk';
import { type Holiday, exchangeOf } from '@/lib/sessions';
import { Scorecard, useJournal } from '@/components/Scorecard';
import { Replay } from '@/components/Replay';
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

const PredictionPanel = dynamic(() => import('@/components/PredictionPanel').then((m) => m.PredictionPanel), {
  loading: () => (
    <div className="panel" role="status">
      Loading forecast tools…
    </div>
  ),
});
const tabs = [
  ['terminal', 'Terminal', CandlestickChart],
  ['forecast', 'Forecast', BrainCircuit],
  ['radar', 'Radar', ScanLine],
  ['paper', 'Paper trades', Wallet],
  ['research', 'F&O & research', Compass],
] as const;
type Tab = (typeof tabs)[number][0];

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
  const [period, setPeriod] = useState('3mo');
  const [interval, setInterval] = useState('1d');
  const [auto, setAuto] = useState(true);
  const [localList, setWatch] = useState(defaultList);
  const cloud = useCloud(localList);
  const watch = cloud.watch;
  const [minutes, setMinutes] = useState(15);
  const [stream, streamingMode] = useState(false);
  const [mounted, mount] = useState(false);
  const [prefs, setPrefs] = useState(false);
  const [hi, language] = useState(false);
  const [info, sessionInfo] = useState<{ days: Holiday[]; calendar: boolean; reminder: string }>({
    days: [],
    calendar: false,
    reminder: 'checking',
  });
  const journal = useJournal();
  const install = useInstall();
  const deviceAlerts = useDeviceAlerts(auto && !install.offline, info.days);
  useEffect(() => {
    try {
      mount(true);
      const url = new URL(location.href);
      const target = url.searchParams.get('stock'),
        section = url.searchParams.get('tab');
      if (target && /^[A-Z0-9^][A-Z0-9^&_.-]{0,47}$/.test(target)) setTicker(target);
      if (section && tabs.some((t) => t[0] === section)) setTab(section as Tab);
      streamingMode(localStorage.getItem('sp_stream') === 'on');
      language(localStorage.getItem('sp_lang') === 'hi');
    } catch {}
    let active = true;
    const sync = () =>
      fetch('/api/session')
        .then((r) => r.json())
        .then((x) => {
          if (active && Array.isArray(x.days)) sessionInfo(x);
        })
        .catch(() => {});
    void sync();
    const id = window.setInterval(sync, 3600000);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production')
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrefs(false);
      if (
        e.key === '/' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault();
        document.getElementById('stock-search')?.focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      active = false;
      clearInterval(id);
      window.removeEventListener('keydown', key);
    };
  }, []);
  function switchLang() {
    language(!hi);
    try {
      localStorage.setItem('sp_lang', hi ? 'en' : 'hi');
    } catch {}
  }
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
    session,
    delay,
    visibleTab,
    streaming,
    now,
    reload,
  } = useStockData(ticker, period, interval, auto && !install.offline, info.days, stream);
  const p = forecast.value;
  const selected = (symbol: string) => {
    setTicker(symbol);
    setTab('terminal');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const switchPeriod = (next: string) => {
    setPeriod(next);
    setInterval(['1d', '5d'].includes(next) ? '5m' : next === '1mo' ? '1h' : '1d');
  };
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('stockprophet_watchlist') || 'null');
      if (
        Array.isArray(saved) &&
        saved.every((s) => typeof s === 'string' && /^[A-Z0-9^&_.-]{1,48}$/.test(s))
      )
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
    if (cloud.connected) {
      void cloud.sync(watch.includes(symbol) ? 'remove' : 'add', symbol);
      return;
    }
    const next = watch.includes(symbol) ? watch.filter((t) => t !== symbol) : [...watch, symbol];
    setWatch(next);
    try {
      localStorage.setItem('stockprophet_watchlist', JSON.stringify(next));
    } catch {}
  }
  return (
    <>
      <header className="topline">
        <div className="mast">
          <button
            className="identity"
            onClick={() => setTab('terminal')}
            aria-label="StockProphet India home"
          >
            <img alt="" src="/mark.svg" width="35" height="35" />
            <h1>
              Stock<span>Prophet</span>
            </h1>
            <em>IN</em>
          </button>
          <StockSearch onSelect={selected} />
          <div className="utilities">
            <button className="session-label" onClick={() => setPrefs(true)}>
              <i className={mounted ? session.status : 'closed'} />
              {!mounted
                ? 'Market hours'
                : hi
                  ? session.status === 'open'
                    ? 'बाज़ार खुला'
                    : 'बाज़ार बंद'
                  : session.status === 'open'
                    ? 'Market open'
                    : session.status === 'pre-market'
                      ? 'Pre-market'
                      : 'Market closed'}
            </button>
            <button
              className="iconbtn"
              aria-label={auto ? 'Pause refresh' : 'Resume refresh'}
              title={auto ? 'Refresh every ' + delay / 1000 + 's · Click to pause' : 'Resume updates'}
              onClick={() => setAuto(!auto)}
            >
              {auto ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              className="iconbtn"
              aria-label="Display and data settings"
              title="Display and data settings"
              onClick={() => setPrefs(true)}
            >
              <Settings2 size={18} />
              {['expired', 'soon'].includes(info.reminder) && <i className="warning-dot" />}
            </button>
          </div>
        </div>
        <nav aria-label="Workspace">
          {tabs.map(([id, label, Icon], ix) => (
            <button
              aria-current={tab === id ? 'page' : undefined}
              key={id}
              onClick={() => {
                setTab(id);
                window.scrollTo(0, 0);
              }}
            >
              <Icon size={17} />
              <span className="nav-long">
                {hi ? ['टर्मिनल', 'पूर्वानुमान', 'रडार', 'पेपर ट्रेड', 'रिसर्च'][ix] : label}
              </span>
              <span className="nav-short">
                {hi
                  ? ['टर्मिनल', 'अनुमान', 'रडार', 'ट्रेड', 'रिसर्च'][ix]
                  : ['Terminal', 'Forecast', 'Radar', 'Paper', 'Research'][ix]}
              </span>
            </button>
          ))}
          <span className="nav-time">
            <Clock3 size={14} />
            <time suppressHydrationWarning>
              {new Date(now).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}{' '}
              IST
            </time>
          </span>
        </nav>
      </header>
      {prefs && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => setPrefs(false)}
          className="settings card"
        >
          <div className="card-head">
            <h3>
              <Settings2 size={18} />
              Workspace settings
            </h3>
            <button onClick={() => setPrefs(false)} aria-label="Close settings">
              <X size={20} />
            </button>
          </div>
          <div className="p-5 space-y-5 text-sm">
            <CloudAccount cloud={cloud} />
            {install.panel}
            <div className="flex items-center justify-between">
              <span>Navigation language</span>
              <button onClick={switchLang} className="action">
                <Globe2 size={15} />
                {hi ? 'English' : 'हिन्दी'}
              </button>
            </div>
            <div>
              <b>{session.exchange} calendar</b>
              <p className="hint">
                Regular hours in IST. Special sessions may differ.{' '}
                {info.calendar
                  ? 'Calendar from Upstox.'
                  : 'Holiday calendar unavailable. Weekday estimate only.'}
              </p>
              {info.days
                .filter((d) => d.markets.includes(session.exchange))
                .slice(0, 4)
                .map((d) => (
                  <div className="flex justify-between gap-3 py-2 border-b text-xs" key={d.date}>
                    <time>{d.date}</time>
                    <span>{d.name}</span>
                  </div>
                ))}
            </div>
            <div>
              <label className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={stream}
                  onChange={(e) => {
                    streamingMode(e.target.checked);
                    try {
                      localStorage.setItem('sp_stream', e.target.checked ? 'on' : 'off');
                    } catch {}
                  }}
                />{' '}
                Upstox live ticks
              </label>
              <p className="hint">
                Uses the broker WebSocket during the regular session for supported symbols. Snapshots continue
                for other fields and as fallback. Streaming can increase hosting usage.
              </p>
            </div>
            <div>
              <b>Data connection</b>
              <p className="hint">
                {q?.feed_source || 'No quote'} · {status} · {ist(q?.traded_at)}
                <br />
                Refresh {auto ? 'every ' + delay / 1000 + ' seconds while visible' : 'paused'}. The chart uses{' '}
                {history?.source || 'the available provider'}. Times are in IST.
              </p>
              <p className="hint">
                {
                  (
                    {
                      unconfigured: 'Upstox unavailable. Using fallback data where possible.',
                      unknown: 'Token expiry metadata unavailable.',
                      expired: 'Upstox token date has passed. Check the production secret.',
                      soon: 'Upstox token expires within seven days.',
                      none: 'No upcoming token expiry detected.',
                    } as Record<string, string>
                  )[info.reminder]
                }
              </p>
            </div>
            <Backups watch={watch} cloud={cloud} />
            <p className="hint">Press / to search. Tap the star to toggle a stock in the active watchlist.</p>
          </div>
        </dialog>
      )}
      <div className="workspace">
        {install.banner}
        {cloud.error && (
          <div role="alert" className="notice">
            {cloud.error}{' '}
            <button className="underline" onClick={() => setPrefs(true)}>
              Open settings
            </button>
          </div>
        )}
        {cloud.connected && (
          <button className="sync-strip" onClick={() => setPrefs(true)}>
            {cloud.busy ? 'Syncing…' : 'Cloud watchlist · ' + watch.length + ' stocks'}
          </button>
        )}
        <IndicesBar onSelectIndex={selected} enabled={auto && visibleTab} summary={q} />
        {(!auto || session.holiday || ['soon', 'expired'].includes(info.reminder)) && (
          <div className="notice">
            {!auto ? 'Automatic updates paused. ' : ''}
            {session.holiday && 'Trading holiday · ' + session.holiday + '. '}
            {info.reminder === 'soon'
              ? 'Upstox token expires within seven days.'
              : info.reminder === 'expired'
                ? 'Check Upstox token expiry.'
                : ''}
          </div>
        )}
        <div className={tab === 'terminal' ? 'desk' : 'min-w-0 space-y-4'}>
          <div className={tab === 'terminal' ? 'left-pane' : 'solo-wrap'}>
            <div className={tab === 'terminal' ? 'chart-panel card' : 'chart-panel card solo'}>
              <div className="quote-head">
                <div className="ticker-block">
                  <Avatar symbol={ticker} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 aria-label={ticker}>{ticker.replace(/\.(NS|BO)$/, '')}</h2>
                      <small>{session.exchange}</small>
                      <button
                        disabled={cloud.busy || cloud.loading}
                        title={cloud.connected ? 'Toggle cloud watchlist' : 'Toggle watchlist'}
                        aria-label="Toggle watchlist"
                        aria-pressed={watch.includes(ticker)}
                        onClick={() => toggle(ticker)}
                      >
                        <Star
                          size={16}
                          className={
                            watch.includes(ticker) ? 'text-amber-300 fill-amber-300' : 'text-slate-400'
                          }
                        />
                      </button>
                    </div>
                    <p>{q?.name || 'Selected instrument'}</p>
                  </div>
                </div>
                <div className="quote-actions">
                  <TradeReportModal key={'report-' + ticker} summary={q} prediction={p} />
                  {tab === 'terminal' && (
                    <button
                      className="iconbtn"
                      title="Price alerts"
                      aria-label="Price alerts"
                      onClick={() => {
                        const box = document.querySelector<HTMLDetailsElement>('#alerts');
                        if (box) {
                          box.open = true;
                          box.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                    >
                      <Bell size={17} />
                    </button>
                  )}
                  {tab !== 'forecast' && (
                    <button className="action" onClick={() => setTab('forecast')}>
                      <Sparkles size={16} />
                      {hi ? 'अनुमान' : 'Forecast'}
                    </button>
                  )}
                </div>
              </div>
              <div className="quote-line">
                <div className="big-value">{q ? formatINR(q.current_price) : '—'}</div>
                {q && (
                  <strong className={q.day_change >= 0 ? 'gain' : 'loss'}>
                    {q.day_change >= 0 ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}
                    {q.day_change > 0 ? '+' : ''}
                    {formatINR(q.day_change)} ({formatPercent(q.day_change_pct)})
                  </strong>
                )}
                <div className="quote-meta">
                  <span className={status === 'Live' ? 'gain' : ''}>
                    {q?.feed_source || 'Quote'} · {status}
                    {streaming ? ' · Stream' : ''}
                  </span>
                  <span>
                    {q?.feed_source?.includes('Daily close') && q.quoted_at
                      ? new Date(q.quoted_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          timeZone: 'Asia/Kolkata',
                        })
                      : ist(q?.traded_at)}
                  </span>
                </div>
              </div>
              {(error || (chartError && tab === 'terminal') || q?.stale) && (
                <div role="alert" className="notice flex items-center gap-3 text-sm text-amber-200">
                  {error
                    ? 'Quote refresh failed.'
                    : q?.stale
                      ? 'Cached quote.'
                      : 'Chart data is unavailable.'}
                  <button disabled={!auto} onClick={reload} className="flex items-center gap-1 underline">
                    <RefreshCcw size={14} />
                    {auto ? 'Retry' : 'Resume refresh first'}
                  </button>
                </div>
              )}
              {tab === 'terminal' && (
                <TradingViewChart
                  symbol={ticker}
                  source={history?.source}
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
              )}
            </div>
            {tab === 'terminal' && (
              <>
                <StatsCards summary={q} loading={loading} live={status === 'Live'} />
                <TechnicalGauge key={'tech-' + ticker} symbol={ticker} enabled={auto && visibleTab} />
                {q && (
                  <details className="panel" id="alerts">
                    <summary className="cursor-pointer font-semibold">
                      {hi ? 'प्राइस अलर्ट' : 'Price alerts'} · {ticker}
                    </summary>
                    <PriceAlerts
                      key={'alert-' + ticker}
                      symbol={ticker}
                      currentPrice={q.current_price}
                      active={status === 'Live'}
                    />
                    {deviceAlerts}
                    <BackgroundAlerts
                      key={ticker + cloud.id}
                      symbol={ticker}
                      cloud={cloud}
                      price={q.current_price}
                      settings={() => setPrefs(true)}
                    />
                  </details>
                )}
              </>
            )}
          </div>
          {tab === 'terminal' && (
            <aside className="right-pane">
              <WatchCard
                watch={watch}
                selected={ticker}
                enabled={auto && visibleTab}
                summary={q}
                choose={selected}
                hi={hi}
              />
              <Study bars={history?.bars || []} ind={indicators?.data || []} interval={interval} hi={hi} />
            </aside>
          )}
          {tab === 'forecast' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-lg">{hi ? 'अनुमान की अवधि' : 'Forecast horizon'}</h2>
                <div className="flex flex-wrap gap-1">
                  {[5, 10, 15, 30, 60, 120].map((m) => (
                    <button
                      key={m}
                      aria-pressed={m === minutes}
                      onClick={() => setMinutes(m)}
                      className={
                        'text-sm px-3 py-2 rounded-lg ' +
                        (m === minutes ? 'bg-primary text-white' : 'bg-secondary')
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
              {p && <BeginnerVerdict hi={hi} prediction={p} expired={expired(p, now)} />}
              <PredictionPanel
                prediction={p}
                loading={forecast.loading}
                horizonMinutes={minutes}
                onGenerate={() =>
                  forecast.run(async () => {
                    const result = await api.getPrediction(ticker, minutes);
                    if (result.symbol !== ticker || result.horizon_minutes !== minutes)
                      throw Error('Forecast mismatch');
                    journal.save(result);
                    return result;
                  })
                }
              />
              <Scorecard journal={journal} selected={ticker} />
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
              <Radar summary={q} onSelect={selected} enabled={auto && visibleTab} />
              <StockExplorer
                currentTicker={ticker}
                onSelectStock={selected}
                watchlist={watch}
                onToggleWatchlist={toggle}
              />
            </section>
          )}
          {tab === 'paper' && (
            <>
              <PaperTrading
                summary={q}
                status={status}
                onSelect={setTicker}
                onForecast={() => setTab('forecast')}
              />
              <Replay key={'replay-' + ticker} symbol={ticker} />
            </>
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
        </div>
        <footer className="border-t pt-4 text-xs leading-5 text-muted-foreground">
          Educational simulations only. Quotes can be delayed. All times in IST. Session times are estimates.
          Special hours may differ. Paper orders do not reach a broker.
        </footer>
      </div>
    </>
  );
}
