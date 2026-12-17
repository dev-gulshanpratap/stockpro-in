'use client';

import { useState, useEffect } from 'react';
import { Badge } from './ui/badge';
import { ChevronRight, Layers, Star } from 'lucide-react';
import { api } from '@/lib/api';
import type { SearchResult } from '@/lib/types';

interface StockExplorerProps {
  currentTicker: string;
  onSelectStock: (symbol: string) => void;
  watchlist: string[];
  onToggleWatchlist: (symbol: string) => void;
}

const CATEGORY_MAP: { label: string; sector: string; icon: string }[] = [
  { label: 'My Watchlist', sector: 'MY_WATCHLIST', icon: '⭐' },
  { label: 'Popular', sector: 'ALL_POPULAR', icon: '🔥' },
  { label: 'Banking', sector: 'Banking', icon: '🏦' },
  { label: 'IT & Tech', sector: 'IT', icon: '💻' },
  { label: 'Auto & EV', sector: 'Auto', icon: '🚗' },
  { label: 'Defence', sector: 'Defence', icon: '🛡️' },
  { label: 'Railways', sector: 'Railways', icon: '🚆' },
  { label: 'Energy & Power', sector: 'Power', icon: '⚡' },
  { label: 'Oil & Gas', sector: 'Oil & Gas', icon: '⛽' },
  { label: 'Pharma', sector: 'Pharma', icon: '💊' },
  { label: 'FMCG', sector: 'FMCG', icon: '🛒' },
  { label: 'Metals & Mining', sector: 'Metal', icon: '⛏️' },
  { label: 'Infrastructure', sector: 'Infrastructure', icon: '🏗️' },
  { label: 'Retail & QSR', sector: 'Retail', icon: '🛍️' },
  { label: 'Finance & NBFC', sector: 'Finance', icon: '💰' },
  { label: 'PSU Stocks', sector: 'PSU', icon: '🏛️' },
];

const DEFAULT_POPULAR_STOCKS: SearchResult[] = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', exchange: 'NSE', sector: 'Oil & Gas' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', exchange: 'NSE', sector: 'IT' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', exchange: 'NSE', sector: 'Banking' },
  { symbol: 'TMPV.NS', name: 'Tata Motors Passenger Vehicles', exchange: 'NSE', sector: 'Auto' },
  { symbol: 'ETERNAL.NS', name: 'Eternal (Zomato)', exchange: 'NSE', sector: 'Tech' },
  { symbol: 'HAL.NS', name: 'Hindustan Aeronautics', exchange: 'NSE', sector: 'Defence' },
  { symbol: 'IRFC.NS', name: 'IRFC', exchange: 'NSE', sector: 'Finance' },
  { symbol: 'SUZLON.NS', name: 'Suzlon Energy', exchange: 'NSE', sector: 'Power' },
  { symbol: 'SBIN.NS', name: 'State Bank of India', exchange: 'NSE', sector: 'Banking' },
  { symbol: 'JIOFIN.NS', name: 'Jio Financial Services', exchange: 'NSE', sector: 'Finance' },
  { symbol: 'RVNL.NS', name: 'Rail Vikas Nigam', exchange: 'NSE', sector: 'Railways' },
  { symbol: 'BEL.NS', name: 'Bharat Electronics', exchange: 'NSE', sector: 'Defence' },
  { symbol: 'PAYTM.NS', name: 'Paytm (One97)', exchange: 'NSE', sector: 'Fintech' },
  { symbol: 'INFY.NS', name: 'Infosys', exchange: 'NSE', sector: 'IT' },
  { symbol: 'ITC.NS', name: 'ITC Limited', exchange: 'NSE', sector: 'FMCG' },
  { symbol: 'TATASTEEL.NS', name: 'Tata Steel', exchange: 'NSE', sector: 'Metal' },
];

export function StockExplorer({
  currentTicker,
  onSelectStock,
  watchlist,
  onToggleWatchlist,
}: StockExplorerProps) {
  const [sectors, setSectors] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL_POPULAR');
  const [stocks, setStocks] = useState<SearchResult[]>(DEFAULT_POPULAR_STOCKS);
  const [loading, setLoading] = useState<boolean>(false);
  const [stockCount, setStockCount] = useState<number | null>(null);

  useEffect(() => {
    async function fetchCount() {
      try {
        const res = await api.getStockCount();
        if (res?.total) setStockCount(res.total);
      } catch (err) {
        console.error('Failed to load stock count:', err);
      }
    }
    fetchCount();
    api
      .getSectors()
      .then(setSectors)
      .catch(() => setSectors([]));
  }, []);

  useEffect(() => {
    let current = true;
    setLoading(false);
    async function loadStocks() {
      if (selectedCategory === 'MY_WATCHLIST') {
        if (watchlist.length === 0) {
          setStocks([]);
          return;
        }
        // Build search results from watchlist
        const wlStocks: SearchResult[] = watchlist.map((sym) => {
          const found = DEFAULT_POPULAR_STOCKS.find((s) => s.symbol === sym);
          return (
            found || {
              symbol: sym,
              name: sym.replace('.NS', '').replace('.BO', ''),
              exchange: sym.endsWith('.BO') ? 'BSE' : 'NSE',
              sector: 'Watchlist',
            }
          );
        });
        setStocks(wlStocks);
        return;
      }

      if (selectedCategory === 'ALL_POPULAR') {
        setStocks(DEFAULT_POPULAR_STOCKS);
        return;
      }

      setStocks([]);
      setLoading(true);
      try {
        const list = await api.getSectorStocks(selectedCategory);
        if (current) setStocks(list && list.length > 0 ? list : []);
      } catch (err) {
        console.error('Failed to fetch sector stocks:', err);
      } finally {
        if (current) setLoading(false);
      }
    }
    loadStocks();
    return () => {
      current = false;
    };
  }, [selectedCategory, watchlist]);

  return (
    <div className="w-full mt-6 mb-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold tracking-wide uppercase text-foreground">
            Browse stocks & sectors
          </h3>
          <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground ml-1">
            {stockCount ? stockCount + ' symbols' : 'Stock directory'}
          </Badge>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Sector
          <select
            className="max-w-48 rounded-lg p-2 text-foreground bg-secondary"
            value={sectors.includes(selectedCategory) ? selectedCategory : 'ALL_POPULAR'}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="ALL_POPULAR">Browse all sectors</option>
            {sectors.map((sector) => (
              <option key={sector} value={sector}>
                {sector}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Category Pills (Horizontal Scrollable) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-muted">
        {CATEGORY_MAP.map((cat) => {
          const isActive = selectedCategory === cat.sector;
          const countBadge = cat.sector === 'MY_WATCHLIST' ? ` (${watchlist.length})` : '';
          return (
            <button
              key={cat.sector}
              type="button"
              onClick={() => setSelectedCategory(cat.sector)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm font-bold'
                  : 'bg-secondary/40 text-muted-foreground border-border/50 hover:bg-secondary/80 hover:text-foreground'
              }`}
            >
              <span>{cat.icon}</span>
              <span>
                {cat.label}
                {countBadge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Stock Cards Grid */}
      <div className="mt-3">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-card/40 border border-border/40 animate-pulse" />
            ))}
          </div>
        ) : stocks.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl flex flex-col items-center justify-center gap-2">
            <Star className="h-6 w-6 text-yellow-500/60" />
            {selectedCategory === 'MY_WATCHLIST' ? (
              <span>
                Aapki Watchlist abhi khali hai. Kisi bhi stock par ★ click karke yahan add karein!
              </span>
            ) : (
              <span>No stocks found in this category. Search bar se search karein.</span>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {stocks.map((stock) => {
              const isSelected = currentTicker.toUpperCase() === stock.symbol.toUpperCase();
              const isStarred = watchlist.includes(stock.symbol);

              return (
                <div
                  key={stock.symbol}
                  className={`relative p-2.5 rounded-xl transition-all border flex flex-col justify-between group overflow-hidden ${
                    isSelected
                      ? 'bg-primary/10 border-primary shadow-sm ring-1 ring-primary'
                      : 'bg-card hover:bg-accent/40 border-border/60 hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 w-full">
                    <button
                      type="button"
                      onClick={() => onSelectStock(stock.symbol)}
                      className="font-bold text-xs truncate group-hover:text-primary transition-colors text-left flex-1"
                    >
                      {stock.symbol.replace('.NS', '').replace('.BO', '')}
                    </button>

                    <div className="flex items-center gap-1">
                      {/* Star Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlist(stock.symbol);
                        }}
                        className={`p-0.5 rounded hover:scale-125 transition-transform ${
                          isStarred ? 'text-yellow-400' : 'text-muted-foreground/40 hover:text-yellow-400'
                        }`}
                        title={isStarred ? 'Remove from Watchlist' : 'Add to Watchlist'}
                      >
                        <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-yellow-400' : ''}`} />
                      </button>

                      <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 uppercase font-mono">
                        {stock.exchange || 'NSE'}
                      </Badge>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectStock(stock.symbol)}
                    className="mt-1 flex items-center justify-between w-full text-left"
                  >
                    <span
                      className="text-[11px] text-muted-foreground truncate max-w-[110px]"
                      title={stock.name}
                    >
                      {stock.name}
                    </span>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-primary">
                      <ChevronRight className="h-3 w-3" />
                    </span>
                  </button>

                  {isSelected && (
                    <div className="absolute top-0 right-0 w-2 h-2 bg-primary rounded-bl-full" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
