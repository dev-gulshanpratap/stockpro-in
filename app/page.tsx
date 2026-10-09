"use client";

import { useState, useEffect } from "react";
import { Activity } from "lucide-react";
import { IndicesBar } from "@/components/IndicesBar";
import { StockExplorer } from "@/components/StockExplorer";
import { StockSearch } from "@/components/StockSearch";
import { StatsCards } from "@/components/StatsCards";
import { PriceChart } from "@/components/PriceChart";
import { IndicatorPanel } from "@/components/IndicatorPanel";
import { PredictionPanel } from "@/components/PredictionPanel";
import { SentimentPanel } from "@/components/SentimentPanel";
import { BacktestPanel } from "@/components/BacktestPanel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useStockData } from "@/hooks/use-stock-data";
import { api } from "@/lib/api";
import type { PredictionResponse, SentimentResponse, BacktestResult } from "@/lib/types";

export default function Home() {
  const [ticker, setTicker] = useState("RELIANCE.NS");
  const [period, setPeriod] = useState("1y");
  const [interval, setInterval] = useState("1d");

  // State for on-demand actions
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [predLoading, setPredLoading] = useState(false);
  const [predictionHorizon, setPredictionHorizon] = useState(120); // default 2hr
  
  const [sentiment, setSentiment] = useState<SentimentResponse | null>(null);
  const [sentLoading, setSentLoading] = useState(false);
  
  const [backtest, setBacktest] = useState<BacktestResult | null>(null);
  const [backtestLoading, setBacktestLoading] = useState(false);

  // Fetch core data (summary, history, indicators)
  const { summary, history, indicators, loading: dataLoading } = useStockData(ticker, period, interval);

  // Reset secondary panels when ticker changes
  useEffect(() => {
    setPrediction(null);
    setSentiment(null);
    setBacktest(null);
  }, [ticker]);

  // Smart interval logic
  useEffect(() => {
    if (period === '1d' || period === '5d') {
      if (interval === '1d') setInterval('5m'); // Default to 5m for intraday if current is 1d
    } else if (period === '1mo') {
      if (interval !== '1h' && interval !== '1d') setInterval('1h');
    } else {
      setInterval('1d'); // Default to 1d for 3mo, 1y, 5y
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

  return (
    <>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 py-4 border-b">
        <div className="flex items-center gap-2">
          <Activity className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-black tracking-tight">StockProphet India</h1>
            <p className="text-xs text-muted-foreground">AI-Powered NSE/BSE Terminal</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          {summary && (
            <Badge variant="outline" className={`hidden md:inline-flex ${summary.market_status.toLowerCase() === 'open' ? 'border-green-500 text-green-500' : 'border-red-500 text-red-500'}`}>
              MARKET {summary.market_status.toUpperCase()}
            </Badge>
          )}
          <StockSearch onSelect={setTicker} />
        </div>
      </header>

      {/* Groww-style Indices Bar */}
      <IndicesBar onSelectIndex={setTicker} />

      {/* Groww-style Explore Stocks by Sector/Category */}
      <StockExplorer currentTicker={ticker} onSelectStock={setTicker} />

      {/* Ticker Header */}
      {summary && !dataLoading && (
        <div className="flex items-center gap-3 mt-4">
          <h2 className="text-3xl font-bold">{summary.symbol}</h2>
          <span className="text-xl text-muted-foreground">{summary.name}</span>
          <Badge className="ml-2 bg-secondary text-secondary-foreground">{summary.exchange}</Badge>
        </div>
      )}

      {/* Main Stats Grid */}
      <StatsCards summary={summary} loading={dataLoading} />

      {/* Charts Section */}
      <Tabs defaultValue="price" className="w-full mb-8">
        <TabsList className="mb-4">
          <TabsTrigger value="price">Price Chart</TabsTrigger>
          <TabsTrigger value="indicators">Technical Indicators</TabsTrigger>
        </TabsList>
        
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

      {/* AI Prediction Full Width Panel */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            AI Forecaster
          </h3>
          <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-1">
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
                className={`px-3 py-1 rounded text-xs font-bold transition-all ${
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
        <PredictionPanel 
          prediction={prediction} 
          loading={predLoading} 
          onGenerate={handleGeneratePrediction}
          horizonMinutes={predictionHorizon}
        />
      </section>

      {/* Bottom Grid: Sentiment & Backtest */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <SentimentPanel sentiment={sentiment} loading={sentLoading} onAnalyze={handleAnalyzeSentiment} />
        <BacktestPanel backtest={backtest} loading={backtestLoading} onRun={handleRunBacktest} />
      </div>
    </>
  );
}
