"use client";

import { useState, useEffect } from "react";
import {
  Activity,
  Star,
  CandlestickChart,
  TrendingUp,
  Layers,
  Zap,
  BrainCircuit,
  Wallet,
  Compass,
  ArrowRight,
} from "lucide-react";
import { IndicesBar } from "@/components/IndicesBar";
import { MarketScreener } from "@/components/MarketScreener";
import { OptionInsights } from "@/components/OptionInsights";
import { PaperTrading } from "@/components/PaperTrading";
import { StockExplorer } from "@/components/StockExplorer";
import { StockSearch } from "@/components/StockSearch";
import { StatsCards } from "@/components/StatsCards";
import { PriceChart } from "@/components/PriceChart";
import { TradingViewChart } from "@/components/TradingViewChart";
import { TradeTicket } from "@/components/TradeTicket";
import { BeginnerVerdict } from "@/components/BeginnerVerdict";
import { IndicatorPanel } from "@/components/IndicatorPanel";
import { PredictionPanel } from "@/components/PredictionPanel";
import { SentimentPanel } from "@/components/SentimentPanel";
import { BacktestPanel } from "@/components/BacktestPanel";
import { TechnicalGauge } from "@/components/TechnicalGauge";
import { MarketHeatmap } from "@/components/MarketHeatmap";
import { PriceAlerts } from "@/components/PriceAlerts";
import { TradeReportModal } from "@/components/TradeReportModal";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useStockData } from "@/hooks/use-stock-data";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import type { PredictionResponse, SentimentResponse, BacktestResult } from "@/lib/types";

type MainSection = "terminal" | "forecast" | "radar" | "papertrading" | "fno";

export default function Home() {
  const [mainSection, setMainSection] = useState<MainSection>("terminal");
  const [ticker, setTicker] = useState("RELIANCE.NS");
  const [period, setPeriod] = useState("1y");
  const [interval, setInterval] = useState("1d");

  // Live Auto-Refresh State (8 seconds poll)
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Watchlist State persisted in localStorage
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("stockprophet_watchlist");
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to load watchlist", e);
      }
    }
    return ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "TATAMOTORS.NS", "HAL.NS", "IRFC.NS"];
  });

  const handleToggleWatchlist = (symbol: string) => {
    setWatchlist((prev) => {
      const next = prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol];
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("stockprophet_watchlist", JSON.stringify(next));
        } catch (e) {
          console.error("Failed to save watchlist", e);
        }
      }
      return next;
    });
  };

  // State for on-demand actions
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [predLoading, setPredLoading] = useState(false);
  const [predictionHorizon, setPredictionHorizon] = useState(120); // default 2hr
  
  const [sentiment, setSentiment] = useState<SentimentResponse | null>(null);
  const [sentLoading, setSentLoading] = useState(false);
  
  const [backtest, setBacktest] = useState<BacktestResult | null>(null);
  const [backtestLoading, setBacktestLoading] = useState(false);

  // Fetch core data (summary, history, indicators) with real-time 3s auto-refresh
  const { summary, history, indicators, loading: dataLoading } = useStockData(ticker, period, interval, autoRefresh);

  // Reset secondary panels when ticker changes
  useEffect(() => {
    setPrediction(null);
    setSentiment(null);
    setBacktest(null);
  }, [ticker]);

  // Smart interval logic
  useEffect(() => {
    if (period === '1d' || period === '5d') {
      if (interval === '1d') setInterval('5m');
    } else if (period === '1mo') {
      if (interval !== '1h' && interval !== '1d') setInterval('1h');
    } else {
      setInterval('1d');
    }
  }, [period]);

  const handleGeneratePrediction = async () => {
    setPredLoading(true);
    try {
      const res = await api.getPrediction(ticker, predictionHorizon);
      setPrediction(res);
    } catch (err) {
      console.error(err);
    } finally {
      setPredLoading(false);
    }
  };

  const handleAnalyzeSentiment = async () => {
    setSentLoading(true);
    try {
      const res = await api.getSentiment(ticker);
      setSentiment(res);
    } catch (err) {
      console.error(err);
    } finally {
      setSentLoading(false);
    }
  };

  const handleRunBacktest = async () => {
    setBacktestLoading(true);
    try {
      const res = await api.runBacktest(ticker);
      setBacktest(res);
    } catch (err) {
      console.error(err);
    } finally {
      setBacktestLoading(false);
    }
  };

  const isCurrentInWatchlist = summary ? watchlist.includes(summary.symbol) : watchlist.includes(ticker);

  const handleSelectStockAndGoToTerminal = (newTicker: string) => {
    setTicker(newTicker);
    setMainSection("terminal");
  };

  return (
    <>
      {/* ═══════════ TOP HEADER ═══════════ */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 py-3 border-b">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight">StockProphet India</h1>
              <Badge variant="outline" className="text-[10px] font-bold text-primary border-primary/40">PRO</Badge>
            </div>
            <p className="text-xs text-muted-foreground">AI-Powered NSE/BSE Terminal & Quant Engine</p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Live Auto-Refresh Status Pill */}
          <button
            type="button"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
              autoRefresh
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-sm"
                : "bg-secondary text-muted-foreground border-border/50"
            }`}
            title="Click to toggle auto-refresh"
          >
            <span className="relative flex h-2 w-2">
              {autoRefresh && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${autoRefresh ? "bg-emerald-500" : "bg-muted-foreground"}`}></span>
            </span>
            <span>{autoRefresh ? "⚡ UPSTOX LIVE 3s" : "PAUSED"}</span>
          </button>

          {summary && (
            <Badge variant="outline" className={`hidden sm:inline-flex ${summary.market_status.toLowerCase() === 'open' ? 'border-green-500 text-green-500' : 'border-red-500 text-red-500'}`}>
              MARKET {summary.market_status.toUpperCase()}
            </Badge>
          )}

          <StockSearch onSelect={setTicker} />
        </div>
      </header>

      {/* ═══════════ GROWW-STYLE INDICES BAR ═══════════ */}
      <IndicesBar onSelectIndex={setTicker} />

      {/* ═══════════ MAIN SECTION NAVIGATION TABS ═══════════ */}
      <nav className="flex items-center gap-1.5 p-1.5 bg-secondary/35 backdrop-blur-md rounded-2xl border border-border/60 overflow-x-auto no-scrollbar shadow-sm">
        <button
          type="button"
          onClick={() => setMainSection("terminal")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            mainSection === "terminal"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          }`}
        >
          <CandlestickChart className="h-4 w-4" />
          <span>Charts & Terminal</span>
        </button>

        <button
          type="button"
          onClick={() => setMainSection("forecast")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            mainSection === "forecast"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          }`}
        >
          <BrainCircuit className="h-4 w-4 text-emerald-400" />
          <span>AI Forecast & Signals</span>
          <Badge className="bg-emerald-500/20 text-emerald-400 text-[10px] py-0 px-1.5 border-emerald-500/30">85%+</Badge>
        </button>

        <button
          type="button"
          onClick={() => setMainSection("radar")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            mainSection === "radar"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          }`}
        >
          <Zap className="h-4 w-4 text-amber-400" />
          <span>Market Radar & Screeners</span>
        </button>

        <button
          type="button"
          onClick={() => setMainSection("papertrading")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            mainSection === "papertrading"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          }`}
        >
          <Wallet className="h-4 w-4 text-sky-400" />
          <span>Virtual Paper Trading</span>
          <Badge className="bg-sky-500/20 text-sky-400 text-[10px] py-0 px-1.5 border-sky-500/30 font-mono">₹1L</Badge>
        </button>

        <button
          type="button"
          onClick={() => setMainSection("fno")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            mainSection === "fno"
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          }`}
        >
          <Compass className="h-4 w-4 text-purple-400" />
          <span>F&O Options & Backtest</span>
        </button>
      </nav>

      {/* ═══════════ ACTIVE STOCK TICKER BAR (Shared across sections) ═══════════ */}
      {summary && !dataLoading && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-card/60 border border-border/50">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-black">{summary.symbol}</h2>
                <Badge className="bg-secondary text-secondary-foreground font-semibold text-xs">
                  {summary.symbol.endsWith('.BO') ? 'BSE' : 'NSE'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground truncate max-w-[200px] sm:max-w-none">{summary.name}</p>
            </div>

            <div className="border-l border-border/60 pl-3 hidden sm:block">
              <span className="text-xl font-black font-mono text-foreground">{formatINR(summary.current_price)}</span>
              <span className={`text-xs font-bold ml-2 font-mono ${summary.day_change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {summary.day_change >= 0 ? '+' : ''}{formatINR(summary.day_change)} ({summary.day_change_pct >= 0 ? '+' : ''}{summary.day_change_pct}%)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleWatchlist(summary.symbol)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                isCurrentInWatchlist
                  ? "bg-amber-500/15 text-amber-400 border-amber-500/40 shadow-sm"
                  : "text-muted-foreground border-border/80 hover:text-foreground hover:bg-muted/40"
              }`}
              title={isCurrentInWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
            >
              <Star className={`h-4 w-4 ${isCurrentInWatchlist ? "fill-amber-400 text-amber-400" : ""}`} />
              <span>{isCurrentInWatchlist ? "In Watchlist" : "Add to Watchlist"}</span>
            </button>

            <TradeReportModal summary={summary} prediction={prediction} />

            {mainSection !== "forecast" && (
              <button
                type="button"
                onClick={() => setMainSection("forecast")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all"
              >
                <span>AI Forecast</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ═══════════ SECTION 1: CHARTS & TERMINAL ═══════════ */}
      {mainSection === "terminal" && (
        <section className="space-y-6">
          {/* Main Key Stats Grid */}
          <StatsCards summary={summary} loading={dataLoading} />

          {/* Multi-Timeframe Technical Speedometer Gauge & Matrix */}
          <TechnicalGauge 
            symbol={summary?.symbol || ticker}
            confidence={prediction?.signal?.confidence ?? (summary?.day_change_pct ? (summary.day_change_pct > 0 ? 82 : 45) : 55)}
            direction={prediction?.signal?.direction ?? (summary?.day_change_pct ? (summary.day_change_pct > 0 ? "BULLISH" : "BEARISH") : "NEUTRAL")}
            rsi={indicators?.data?.slice(-1)[0]?.rsi ?? 55}
            macd={indicators?.data?.slice(-1)[0]?.macd ?? 1.2}
            macdSignal={indicators?.data?.slice(-1)[0]?.macd_signal ?? 0.8}
            ema9={indicators?.data?.slice(-1)[0]?.ema_9 ?? summary?.current_price ?? 100}
            ema21={indicators?.data?.slice(-1)[0]?.ema_21 ?? summary?.current_price ?? 98}
            currentPrice={summary?.current_price ?? 100}
          />

          {/* Charts Section with TradingView Candlestick Chart */}
          <Tabs defaultValue="tradingview" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="tradingview" className="flex items-center gap-1.5 font-semibold">
                <CandlestickChart className="h-4 w-4 text-emerald-400" />
                TradingView Candlesticks
              </TabsTrigger>
              <TabsTrigger value="price" className="flex items-center gap-1.5 font-semibold">
                <TrendingUp className="h-4 w-4 text-sky-400" />
                Area Chart
              </TabsTrigger>
              <TabsTrigger value="indicators" className="flex items-center gap-1.5 font-semibold">
                <Layers className="h-4 w-4 text-purple-400" />
                Technical Indicators
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="tradingview" className="mt-0">
              <TradingViewChart 
                bars={history?.bars || []} 
                indicators={indicators?.data || []} 
                loading={dataLoading}
                period={period}
                interval={interval}
                onPeriodChange={setPeriod}
                onIntervalChange={setInterval}
              />
            </TabsContent>

            <TabsContent value="price" className="mt-0">
              <PriceChart 
                bars={history?.bars || []} 
                indicators={indicators?.data || []} 
                loading={dataLoading}
                period={period}
                interval={interval}
                onPeriodChange={setPeriod}
                onIntervalChange={setInterval}
              />
            </TabsContent>
            
            <TabsContent value="indicators" className="mt-0">
              <IndicatorPanel indicators={indicators?.data || []} />
            </TabsContent>
          </Tabs>

          {/* Real-Time Price & Breakout Alert System */}
          <PriceAlerts 
            symbol={summary?.symbol || ticker} 
            currentPrice={summary?.current_price || 0} 
          />

          {/* Quick Beginner Summary Banner inside Terminal */}
          {prediction && (
            <BeginnerVerdict 
              symbol={summary?.symbol || ticker}
              currentPrice={summary?.current_price || prediction.current_price}
              signal={prediction.signal}
              pred15m={prediction.prediction_15min}
            />
          )}
        </section>
      )}

      {/* ═══════════ SECTION 2: AI FORECASTER & TRADE SETUP ═══════════ */}
      {mainSection === "forecast" && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-secondary/30 border border-border/50">
            <div>
              <h3 className="text-xl font-black flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-emerald-400" />
                Institutional AI Forecaster & Trade Setup
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Multi-timeframe Wyckoff VSA + Supertrend + MACD + 85% Win Probability Gate
              </p>
            </div>

            <div className="flex items-center gap-1 bg-background/80 rounded-xl p-1 border border-border/50">
              <span className="text-[11px] font-bold text-muted-foreground px-2 uppercase">Horizon:</span>
              {[
                { label: "5m", value: 5 },
                { label: "10m", value: 10 },
                { label: "15m", value: 15 },
                { label: "30m", value: 30 },
                { label: "1h", value: 60 },
                { label: "2h", value: 120 },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setPredictionHorizon(opt.value)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    predictionHorizon === opt.value
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Beginner Traffic Light Verdict */}
          {prediction && (
            <BeginnerVerdict 
              symbol={summary?.symbol || ticker}
              currentPrice={summary?.current_price || prediction.current_price}
              signal={prediction.signal}
              pred15m={prediction.prediction_15min}
            />
          )}

          {/* Prediction Charts and Probabilities */}
          <PredictionPanel 
            prediction={prediction} 
            loading={predLoading} 
            onGenerate={handleGeneratePrediction}
            horizonMinutes={predictionHorizon}
          />

          {/* Professional Visual Trade Ticket with 1:2 R:R & Virtual Paper Trading Execution */}
          {prediction && (
            <TradeTicket
              symbol={summary?.symbol || ticker}
              currentPrice={summary?.current_price || prediction.current_price}
              signal={prediction.signal}
              pred15m={prediction.prediction_15min}
              predCustom={
                prediction.prediction_30hr && prediction.prediction_30hr.length > 0
                  ? prediction.prediction_30hr[prediction.prediction_30hr.length - 1]
                  : prediction.prediction_15min
              }
            />
          )}
        </section>
      )}

      {/* ═══════════ SECTION 3: MARKET RADAR & SCREENERS ═══════════ */}
      {mainSection === "radar" && (
        <section className="space-y-6">
          {/* Institutional Market Heatmap Treemap */}
          <MarketHeatmap onSelectStock={handleSelectStockAndGoToTerminal} />

          {/* Real-Time Market Screeners (Top Gainers, Losers, 52W High Breakouts) */}
          <MarketScreener onSelectStock={handleSelectStockAndGoToTerminal} />

          {/* Explore Stocks by Sector/Category + Watchlist */}
          <StockExplorer 
            currentTicker={ticker} 
            onSelectStock={handleSelectStockAndGoToTerminal} 
            watchlist={watchlist}
            onToggleWatchlist={handleToggleWatchlist}
          />
        </section>
      )}

      {/* ═══════════ SECTION 4: VIRTUAL PAPER TRADING ═══════════ */}
      {mainSection === "papertrading" && (
        <section className="space-y-6">
          <PaperTrading currentTicker={ticker} currentPrice={summary?.current_price || 0} />
        </section>
      )}

      {/* ═══════════ SECTION 5: F&O OPTIONS & BACKTEST ═══════════ */}
      {mainSection === "fno" && (
        <section className="space-y-6">
          {/* NIFTY & BANK NIFTY Options & PCR Insights */}
          <OptionInsights />

          {/* Bottom Grid: Sentiment & Backtest */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SentimentPanel sentiment={sentiment} loading={sentLoading} onAnalyze={handleAnalyzeSentiment} />
            <BacktestPanel backtest={backtest} loading={backtestLoading} onRun={handleRunBacktest} />
          </div>
        </section>
      )}
    </>
  );
}
