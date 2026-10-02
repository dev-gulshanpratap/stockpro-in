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

export function StockSearch({ onSelect }: StockSearchProps) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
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
    <div className="relative w-full max-w-sm" ref={containerRef}>
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search NSE/BSE stocks (e.g. RELIANCE)..."
          className="pl-9 bg-muted/50 border-muted"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {loading && <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {isOpen && (query.trim().length > 0) && (
        <div className="absolute top-full mt-1 w-full bg-popover border rounded-md shadow-md z-50 overflow-hidden">
          {results.length === 0 && !loading ? (
            <div className="p-4 text-sm text-center text-muted-foreground">No stocks found.</div>
          ) : (
            <ul className="max-h-64 overflow-y-auto">
              {results.map((r) => (
                <li
                  key={r.symbol}
                  className="px-4 py-2 hover:bg-muted cursor-pointer flex flex-col gap-1 border-b last:border-0 border-border/50"
                  onClick={() => {
                    onSelect(r.symbol);
                    setIsOpen(false);
                    setQuery("");
                  }}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{r.symbol}</span>
                    <Badge variant="outline" className="text-[10px] uppercase">{r.exchange}</Badge>
                  </div>
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span className="truncate">{r.name}</span>
                    <span className="text-[10px] bg-secondary px-1.5 rounded text-secondary-foreground ml-2 whitespace-nowrap">{r.sector}</span>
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
