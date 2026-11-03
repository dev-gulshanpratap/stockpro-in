"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { LayoutGrid, TrendingUp, TrendingDown, Layers, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { formatINR, formatPercent } from "@/lib/utils";

interface HeatmapStock {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  marketCapRank: number; // 1 to 5 for tile weight
}

// Preset top 35 Nifty benchmark stocks with representative realistic prices
const BENCHMARK_STOCKS: HeatmapStock[] = [
  // Banking & Financials
  { symbol: "HDFCBANK.NS", name: "HDFC Bank", sector: "Banking", price: 1740.5, changePct: 0.85, marketCapRank: 5 },
  { symbol: "ICICIBANK.NS", name: "ICICI Bank", sector: "Banking", price: 1265.0, changePct: 1.42, marketCapRank: 5 },
  { symbol: "SBIN.NS", name: "State Bank of India", sector: "Banking", price: 820.3, changePct: -0.45, marketCapRank: 4 },
  { symbol: "KOTAKBANK.NS", name: "Kotak Mahindra Bank", sector: "Banking", price: 1780.0, changePct: -0.80, marketCapRank: 3 },
  { symbol: "AXISBANK.NS", name: "Axis Bank", sector: "Banking", price: 1190.2, changePct: 1.15, marketCapRank: 3 },
  { symbol: "BAJFINANCE.NS", name: "Bajaj Finance", sector: "Banking", price: 6950.0, changePct: 2.10, marketCapRank: 4 },

  // IT
  { symbol: "TCS.NS", name: "Tata Consultancy Services", sector: "IT", price: 4120.0, changePct: 1.65, marketCapRank: 5 },
  { symbol: "INFY.NS", name: "Infosys", sector: "IT", price: 1890.4, changePct: 2.35, marketCapRank: 5 },
  { symbol: "HCLTECH.NS", name: "HCL Technologies", sector: "IT", price: 1765.0, changePct: 0.95, marketCapRank: 3 },
  { symbol: "WIPRO.NS", name: "Wipro", sector: "IT", price: 545.2, changePct: -1.10, marketCapRank: 2 },
  { symbol: "TECHM.NS", name: "Tech Mahindra", sector: "IT", price: 1620.0, changePct: 0.50, marketCapRank: 2 },

  // Energy & Oil
  { symbol: "RELIANCE.NS", name: "Reliance Industries", sector: "Energy", price: 1307.9, changePct: 0.60, marketCapRank: 5 },
  { symbol: "ONGC.NS", name: "ONGC", sector: "Energy", price: 295.5, changePct: -0.75, marketCapRank: 3 },
  { symbol: "NTPC.NS", name: "NTPC", sector: "Energy", price: 380.2, changePct: 1.80, marketCapRank: 3 },
  { symbol: "POWERGRID.NS", name: "Power Grid Corp", sector: "Energy", price: 325.0, changePct: 0.40, marketCapRank: 3 },
  { symbol: "COALINDIA.NS", name: "Coal India", sector: "Energy", price: 470.8, changePct: -1.35, marketCapRank: 2 },

  // Auto
  { symbol: "TATAMOTORS.NS", name: "Tata Motors", sector: "Auto", price: 980.5, changePct: 3.10, marketCapRank: 4 },
  { symbol: "MARUTI.NS", name: "Maruti Suzuki", sector: "Auto", price: 12450.0, changePct: 0.70, marketCapRank: 4 },
  { symbol: "M&M.NS", name: "Mahindra & Mahindra", sector: "Auto", price: 2850.0, changePct: 2.45, marketCapRank: 4 },
  { symbol: "BAJAJ-AUTO.NS", name: "Bajaj Auto", sector: "Auto", price: 9600.0, changePct: -0.65, marketCapRank: 3 },
  { symbol: "HEROMOTOCO.NS", name: "Hero MotoCorp", sector: "Auto", price: 5120.0, changePct: -1.40, marketCapRank: 2 },

  // FMCG
  { symbol: "ITC.NS", name: "ITC Ltd", sector: "FMCG", price: 490.2, changePct: -0.30, marketCapRank: 4 },
  { symbol: "HINDUNILVR.NS", name: "Hindustan Unilever", sector: "FMCG", price: 2540.0, changePct: 0.55, marketCapRank: 4 },
  { symbol: "NESTLEIND.NS", name: "Nestle India", sector: "FMCG", price: 2350.0, changePct: -0.85, marketCapRank: 3 },
  { symbol: "BRITANNIA.NS", name: "Britannia Industries", sector: "FMCG", price: 5600.0, changePct: 0.20, marketCapRank: 2 },
  { symbol: "TITAN.NS", name: "Titan Company", sector: "FMCG", price: 3420.0, changePct: 1.25, marketCapRank: 3 },

  // Pharma & Healthcare
  { symbol: "SUNPHARMA.NS", name: "Sun Pharma", sector: "Pharma", price: 1850.0, changePct: 1.90, marketCapRank: 4 },
  { symbol: "CIPLA.NS", name: "Cipla", sector: "Pharma", price: 1540.0, changePct: 0.80, marketCapRank: 3 },
  { symbol: "DRREDDY.NS", name: "Dr Reddy's Labs", sector: "Pharma", price: 6580.0, changePct: -1.20, marketCapRank: 3 },
  { symbol: "APOLLOHOSP.NS", name: "Apollo Hospitals", sector: "Pharma", price: 6850.0, changePct: 2.15, marketCapRank: 2 },

  // Metals & Infra
  { symbol: "TATASTEEL.NS", name: "Tata Steel", sector: "Metals", price: 155.4, changePct: 2.80, marketCapRank: 3 },
  { symbol: "JSWSTEEL.NS", name: "JSW Steel", sector: "Metals", price: 965.0, changePct: 1.35, marketCapRank: 3 },
  { symbol: "HINDALCO.NS", name: "Hindalco Industries", sector: "Metals", price: 670.0, changePct: 0.40, marketCapRank: 2 },
  { symbol: "LT.NS", name: "Larsen & Toubro", sector: "Metals", price: 3620.0, changePct: 1.10, marketCapRank: 4 },
  { symbol: "ADANIENT.NS", name: "Adani Enterprises", sector: "Metals", price: 2980.0, changePct: -2.30, marketCapRank: 3 },
];

interface MarketHeatmapProps {
  onSelectStock: (symbol: string) => void;
}

export function MarketHeatmap({ onSelectStock }: MarketHeatmapProps) {
  const [activeSector, setActiveSector] = useState<string>("All");

  const sectors = ["All", "Banking", "IT", "Energy", "Auto", "FMCG", "Pharma", "Metals"];

  const filteredStocks = activeSector === "All"
    ? BENCHMARK_STOCKS
    : BENCHMARK_STOCKS.filter((s) => s.sector === activeSector);

  const getHeatmapColor = (changePct: number) => {
    if (changePct >= 2.5) return "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/60 shadow-emerald-500/10";
    if (changePct >= 0.7) return "bg-emerald-700/80 hover:bg-emerald-600 text-emerald-100 border-emerald-500/40";
    if (changePct >= -0.7) return "bg-secondary/70 hover:bg-secondary text-foreground border-border/60";
    if (changePct >= -2.5) return "bg-rose-700/80 hover:bg-rose-600 text-rose-100 border-rose-500/40";
    return "bg-rose-600 hover:bg-rose-500 text-white border-rose-400/60 shadow-rose-500/10";
  };

  return (
    <Card className="bg-card border-border/80 rounded-2xl shadow-sm mb-6 overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50 bg-secondary/20">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black uppercase">
                Institutional Market Heatmap (Sector Treemap)
              </CardTitle>
              <CardDescription className="text-xs">
                Real-Time Sectoral Money Flow • Click any stock to open terminal
              </CardDescription>
            </div>
          </div>

          {/* Sector Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full sm:w-auto">
            {sectors.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSector(sec)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  activeSector === sec
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5">
        {/* Heatmap Legend */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground mb-4 pb-3 border-b border-border/40">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-rose-600"></span>
            <span>&lt; -2.5%</span>
            <span className="h-2.5 w-2.5 rounded bg-rose-700/80 ml-1"></span>
            <span>-0.7% to -2.5%</span>
            <span className="h-2.5 w-2.5 rounded bg-secondary/80 ml-1"></span>
            <span>Neutral</span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-700/80 ml-1"></span>
            <span>+0.7% to +2.5%</span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-600 ml-1"></span>
            <span>&gt; +2.5%</span>
          </div>

          <span className="text-[10px] font-semibold text-muted-foreground hidden md:inline">
            Showing {filteredStocks.length} Stocks
          </span>
        </div>

        {/* Dynamic Responsive Treemap Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {filteredStocks.map((stock) => {
            const isPositive = stock.changePct >= 0;
            const colorClass = getHeatmapColor(stock.changePct);
            const isHeavyweight = stock.marketCapRank >= 4;

            return (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => onSelectStock(stock.symbol)}
                className={`p-3 rounded-xl border text-left transition-all duration-200 transform hover:scale-[1.03] active:scale-[0.98] shadow-sm flex flex-col justify-between ${
                  isHeavyweight ? "col-span-1 md:col-span-2 min-h-[90px]" : "min-h-[85px]"
                } ${colorClass}`}
              >
                <div className="flex items-start justify-between w-full">
                  <div>
                    <span className="text-xs font-black block tracking-tight">
                      {stock.symbol.replace(".NS", "")}
                    </span>
                    <span className="text-[10px] opacity-80 block truncate max-w-[110px]">
                      {stock.name}
                    </span>
                  </div>

                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-black/25 flex items-center gap-0.5">
                    {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {stock.changePct >= 0 ? "+" : ""}{stock.changePct.toFixed(2)}%
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between w-full">
                  <span className="text-xs font-bold opacity-90">
                    {formatINR(stock.price)}
                  </span>
                  <span className="text-[9px] uppercase font-bold tracking-wider opacity-70">
                    {stock.sector}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
