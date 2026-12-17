'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { useDebounce } from '@/hooks/use-debounce';
import { api } from '@/lib/api';
import type { SearchResult } from '@/lib/types';

interface StockSearchProps {
  onSelect: (symbol: string) => void;
}

const POPULAR_STOCKS = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Oil & Gas' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', sector: 'IT' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Banking' },
  { symbol: 'TMPV.NS', name: 'Tata Motors Passenger Vehicles', sector: 'Auto' },
  { symbol: 'ETERNAL.NS', name: 'Eternal (Zomato)', sector: 'Tech' },
  { symbol: 'HAL.NS', name: 'Hindustan Aeronautics', sector: 'Defence' },
  { symbol: 'IRFC.NS', name: 'IRFC', sector: 'Finance' },
  { symbol: 'SUZLON.NS', name: 'Suzlon Energy', sector: 'Power' },
  { symbol: 'SBIN.NS', name: 'State Bank of India', sector: 'Banking' },
  { symbol: 'JIOFIN.NS', name: 'Jio Financial Services', sector: 'Finance' },
  { symbol: 'RVNL.NS', name: 'Rail Vikas Nigam', sector: 'Railways' },
  { symbol: 'PAYTM.NS', name: 'Paytm (One97)', sector: 'Fintech' },
];

export function StockSearch({ onSelect }: StockSearchProps) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 250);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [index, setIndex] = useState(-1);
  const [failed, setFailed] = useState(false);
  const busy = loading || query !== debouncedQuery;
  const choices = query.trim() ? (busy ? [] : results) : POPULAR_STOCKS;
  function choose(symbol: string) {
    onSelect(symbol);
    setIsOpen(false);
    setQuery('');
    setIndex(-1);
  }
  useEffect(() => {
    let active = true;
    setIndex(-1);
    setFailed(false);
    if (!debouncedQuery.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .searchStocks(debouncedQuery)
      .then((v) => {
        if (active) setResults(v);
      })
      .catch(() => {
        if (active) {
          setResults([]);
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery]);
  useEffect(() => {
    if (index >= 0) document.getElementById('stock-option-' + index)?.scrollIntoView({ block: 'nearest' });
  }, [index]);
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative searchbox" ref={containerRef}>
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          id="stock-search"
          type="search"
          placeholder="Search stocks or indices…"
          role="combobox"
          aria-label="Search stocks"
          aria-expanded={isOpen}
          aria-controls="stock-options"
          aria-autocomplete="list"
          aria-activedescendant={isOpen && index >= 0 ? 'stock-option-' + index : undefined}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
              setIndex(-1);
              return;
            }
            if (e.key === 'Tab') {
              setIsOpen(false);
              return;
            }
            if (!choices.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setIsOpen(true);
              setIndex((i) =>
                e.key === 'ArrowDown' ? (i + 1) % choices.length : i <= 0 ? choices.length - 1 : i - 1,
              );
            } else if (e.key === 'Enter' && isOpen) {
              e.preventDefault();
              const item = choices[Math.max(0, index)];
              if (item) choose(item.symbol);
            }
          }}
          className="pl-9 pr-9 bg-muted/60 border-muted/80 text-sm focus-visible:ring-primary h-9"
          value={query}
          onChange={(e) => {
            setIndex(-1);
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {!busy && !query && <kbd>/</kbd>}
        {busy && <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {isOpen && (
        <div className="absolute z-50 top-full w-full mt-2 bg-popover rounded-xl border shadow-xl overflow-hidden">
          {busy && <p className="p-4 text-sm text-muted-foreground">Searching…</p>}
          {!busy && !choices.length && (
            <p className="p-4 text-sm">{failed ? 'Search unavailable. Try again.' : 'No results'}</p>
          )}
          <ul id="stock-options" role="listbox" aria-label="Stocks" className="max-h-72 overflow-y-auto">
            {choices.map((r, i) => (
              <li
                role="option"
                aria-selected={index === i}
                key={r.symbol}
                id={'stock-option-' + i}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r.symbol)}
                className={
                  'px-4 py-2 cursor-pointer hover:bg-muted text-sm ' +
                  (index === i ? 'bg-secondary text-teal-200' : '')
                }
              >
                <b>{r.symbol}</b> · {r.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
