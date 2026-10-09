"use client";

import { useState, useEffect, useRef } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import type { SearchResult } from "@/lib/types";

interface StockSearchProps {
  onSelect: (symbol: string) => void;
}

const POPULAR_STOCKS = [
  { symbol: "RELIANCE.NS", name: "Reliance Industries", sector: "Oil & Gas" },
  { symbol: "TCS.NS", name: "Tata Consultancy Services", sector: "IT" },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank", sector: "Banking" },
  { symbol: "TATAMOTORS.NS", name: "Tata Motors", sector: "Auto" },
  { symbol: "ZOMATO.NS", name: "Zomato", sector: "Tech" },
  { symbol: "HAL.NS", name: "Hindustan Aeronautics", sector: "Defence" },
  { symbol: "IRFC.NS", name: "IRFC", sector: "Finance" },
  { symbol: "SUZLON.NS", name: "Suzlon Energy", sector: "Power" },
  { symbol: "SBIN.NS", name: "State Bank of India", sector: "Banking" },
  { symbol: "JIOFIN.NS", name: "Jio Financial Services", sector: "Finance" },
  { symbol: "RVNL.NS", name: "Rail Vikas Nigam", sector: "Railways" },
  { symbol: "PAYTM.NS", name: "Paytm (One97)", sector: "Fintech" },
];

export function StockSearch({ onSelect }: StockSearchProps) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 250);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function search() {
      if (debouncedQuery.trim().length === 0) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await api.searchStocks(debouncedQuery);
        setResults(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    search();
  }, [debouncedQuery]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full max-w-md" ref={containerRef}>
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search 350+ stocks (e.g. Tata, Zomato, HAL, PNB)..."
          className="pl-9 pr-9 bg-muted/60 border-muted/80 text-sm focus-visible:ring-primary h-9"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {loading && <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {isOpen && (
        <div className="absolute top-full mt-1.5 w-full bg-popover/95 backdrop-blur-md border border-border/80 rounded-xl shadow-2xl z-50 overflow-hidden">
          {query.trim().length === 0 ? (
            <div className="p-3">
              <div className="text-[11px] font-semibold text-muted-foreground tracking-wider uppercase mb-2 px-1">
                🔥 Most Traded on Groww & NSE
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto pr-1">
                {POPULAR_STOCKS.map((s) => (
                  <button
                    key={s.symbol}
                    type="button"
                    onClick={() => {
                      onSelect(s.symbol);
                      setIsOpen(false);
                      setQuery("");
                    }}
                    className="text-left px-2.5 py-1.5 rounded-lg hover:bg-muted/80 transition-colors flex flex-col border border-transparent hover:border-border/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-foreground">{s.symbol.replace('.NS', '')}</span>
                      <span className="text-[9px] text-muted-foreground bg-secondary/80 px-1 py-0.2 rounded">{s.sector}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground truncate">{s.name}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 pt-2 border-t border-border/40 text-[10px] text-muted-foreground text-center">
                Search ANY Indian stock (NSE & BSE) by name or symbol
              </div>
            </div>
          ) : results.length === 0 && !loading ? (
            <div className="p-5 text-sm text-center text-muted-foreground">
              No matching stocks found for &quot;{query}&quot;
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-border/30">
              {results.map((r) => (
                <li
                  key={r.symbol}
                  className="px-3.5 py-2 hover:bg-muted/70 cursor-pointer flex flex-col gap-0.5 transition-colors"
                  onClick={() => {
                    onSelect(r.symbol);
                    setIsOpen(false);
                    setQuery("");
                  }}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm text-foreground">{r.symbol}</span>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono py-0">{r.exchange || "NSE"}</Badge>
                  </div>
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span className="truncate max-w-[220px]">{r.name}</span>
                    {r.sector && (
                      <span className="text-[10px] bg-secondary/90 px-1.5 py-0.5 rounded text-secondary-foreground ml-2 whitespace-nowrap">
                        {r.sector}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
