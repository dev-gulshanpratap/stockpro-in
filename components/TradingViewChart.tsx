'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import {
  createChart,
  ColorType,
  IChartApi,
  CandlestickData,
  HistogramData,
  LineData,
  UTCTimestamp,
  CandlestickSeries,
  HistogramSeries,
  AreaSeries,
  LineSeries,
  LineStyle,
  IPriceLine,
} from 'lightweight-charts';
import { Button } from './ui/button';

import { Skeleton } from './ui/skeleton';
import { formatINR, formatNumber } from '@/lib/utils';
import { CandlestickChart, ChartArea, Zap } from 'lucide-react';
import type { OHLCVBar, IndicatorData } from '@/lib/types';

interface TradingViewChartProps {
  bars: OHLCVBar[];
  indicators: IndicatorData[];
  loading: boolean;
  period: string;
  interval: string;
  onPeriodChange: (p: string) => void;
  onIntervalChange: (i: string) => void;
  currentPrice?: number;
  feedLabel?: string;
  dayChange?: number;
  dayChangePct?: number;
}

const PERIODS = ['1d', '5d', '1mo', '3mo', '1y', '5y'];
const INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

export function TradingViewChart({
  bars,
  indicators,
  loading,
  period,
  interval,
  onPeriodChange,
  onIntervalChange,
  currentPrice,
  feedLabel,
  dayChange,
  dayChangePct,
}: TradingViewChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<ReturnType<ReturnType<IChartApi['timeScale']>['getVisibleLogicalRange']>>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<any>(null);
  const areaSeriesRef = useRef<any>(null);
  const livePriceLineRef = useRef<IPriceLine | null>(null);
  const lastBarRef = useRef<CandlestickData | null>(null);
  const lastVolumeRef = useRef<number>(0);
  const prevPriceRef = useRef<number | null>(null);

  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | 'none'>('none');
  const [chartType, setChartType] = useState<'candles' | 'area'>('candles');
  const [activeOverlays, setActiveOverlays] = useState<string[]>(['EMA_9', 'EMA_21']);
  const [hoveredData, setHoveredData] = useState<{
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    date: string;
  } | null>(null);

  const toggleOverlay = (overlay: string) => {
    setActiveOverlays((prev) =>
      prev.includes(overlay) ? prev.filter((o) => o !== overlay) : [...prev, overlay],
    );
  };

  // Convert bars to Lightweight Charts format
  const chartData = useMemo(() => {
    if (!bars || bars.length === 0) return { candles: [], volume: [], area: [] };

    const sortedBars = [...bars].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Filter duplicates on timestamp
    const seenTimes = new Set<number>();
    const candles: CandlestickData[] = [];
    const volume: HistogramData[] = [];
    const area: LineData[] = [];

    for (const b of sortedBars) {
      const timeInSec = Math.floor(new Date(b.date).getTime() / 1000) as UTCTimestamp;
      if (seenTimes.has(timeInSec)) continue;
      seenTimes.add(timeInSec);

      candles.push({
        time: timeInSec,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
      });

      volume.push({
        time: timeInSec,
        value: b.volume,
        color: b.close >= b.open ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)',
      });

      area.push({
        time: timeInSec,
        value: b.close,
      });
    }

    return { candles, volume, area };
  }, [bars]);

  // Set initial latest bar for HUD
  useEffect(() => {
    if (chartData.candles.length > 0) {
      const last = chartData.candles[chartData.candles.length - 1];
      const vol = chartData.volume[chartData.volume.length - 1]?.value || 0;
      lastBarRef.current = { ...last };
      lastVolumeRef.current = vol;

      setHoveredData({
        open: last.open,
        high: last.high,
        low: last.low,
        close: last.close,
        volume: vol,
        date: new Date((last.time as number) * 1000).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          month: 'short',
          day: 'numeric',
          hour: interval !== '1d' ? '2-digit' : undefined,
          minute: interval !== '1d' ? '2-digit' : undefined,
        }),
      });
    }
  }, [chartData, interval]);

  // Real-time flash effect when price ticks up or down
  useEffect(() => {
    if (!currentPrice || currentPrice <= 0) return;

    if (prevPriceRef.current !== null && prevPriceRef.current !== currentPrice) {
      const dir = currentPrice > prevPriceRef.current ? 'up' : 'down';
      prevPriceRef.current = currentPrice;
      setPriceFlash(dir);
      const timer = setTimeout(() => setPriceFlash('none'), 1200);
      return () => clearTimeout(timer);
    }
    prevPriceRef.current = currentPrice;
  }, [currentPrice]);

  // Keep the quote marker independent of historical OHLC. Do not rewrite a completed candle.
  useEffect(() => {
    if (!currentPrice || !lastBarRef.current) return;
    const last = lastBarRef.current;
    // 3. Update or recreate high-contrast Live Price Line
    const activeSeries = chartType === 'candles' ? candleSeriesRef.current : areaSeriesRef.current;
    if (activeSeries) {
      if (livePriceLineRef.current) {
        try {
          activeSeries.removePriceLine(livePriceLineRef.current);
        } catch (e) {}
        livePriceLineRef.current = null;
      }
      try {
        const isUp = dayChange !== undefined ? dayChange >= 0 : currentPrice >= last.open;
        livePriceLineRef.current = activeSeries.createPriceLine({
          price: currentPrice,
          color: isUp ? '#22c55e' : '#ef4444',
          lineWidth: 2,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: 'Quote',
        });
      } catch (e) {
        console.warn('Price line error:', e);
      }
    }
  }, [currentPrice, chartType, dayChange]);

  // Create & mount chart
  useEffect(() => {
    if (!chartContainerRef.current || chartData.candles.length === 0) return;

    // Clean previous chart instance
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      areaSeriesRef.current = null;
      livePriceLineRef.current = null;
    }

    const container = chartContainerRef.current;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 420,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.08)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.08)' },
      },
      crosshair: {
        vertLine: { color: '#38bdf8', width: 1, style: 2 },
        horzLine: { color: '#38bdf8', width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: 'rgba(148, 163, 184, 0.2)',
        autoScale: true,
      },
      localization: {
        timeFormatter: (time: number) =>
          new Date(time * 1000).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
      },
      timeScale: {
        tickMarkFormatter: (t: number) =>
          interval === '1d'
            ? null
            : new Date(t * 1000).toLocaleTimeString('en-IN', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              }),
        borderColor: 'rgba(148, 163, 184, 0.2)',
        timeVisible: interval !== '1d',
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Volume series (bottom 25%)
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '', // overlay scale
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });
    volumeSeries.setData(chartData.volume);

    // Main series
    if (chartType === 'candles') {
      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderVisible: false,
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
        priceLineVisible: true,
        lastValueVisible: true,
      });
      candleSeries.setData(chartData.candles);
      candleSeriesRef.current = candleSeries;
      areaSeriesRef.current = null;
    } else {
      const areaSeries = chart.addSeries(AreaSeries, {
        topColor: 'rgba(56, 189, 248, 0.35)',
        bottomColor: 'rgba(56, 189, 248, 0.01)',
        lineColor: '#38bdf8',
        lineWidth: 2,
        priceLineVisible: true,
        lastValueVisible: true,
      });
      areaSeries.setData(chartData.area);
      areaSeriesRef.current = areaSeries;
      candleSeriesRef.current = null;
    }

    // Set initial last bar reference
    if (chartData.candles.length > 0) {
      lastBarRef.current = { ...chartData.candles[chartData.candles.length - 1] };
      lastVolumeRef.current = chartData.volume[chartData.volume.length - 1]?.value || 0;
    }

    // Add Live LTP horizontal dotted price line
    const activeSeries = chartType === 'candles' ? candleSeriesRef.current : areaSeriesRef.current;
    if (activeSeries && currentPrice) {
      try {
        const isUp = dayChange !== undefined ? dayChange >= 0 : true;
        livePriceLineRef.current = activeSeries.createPriceLine({
          price: currentPrice,
          color: isUp ? '#22c55e' : '#ef4444',
          lineWidth: 2,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: 'Quote',
        });
      } catch (e) {
        console.warn('Initial price line error:', e);
      }
    }

    // Indicator Lines (EMA 9, EMA 21, SMA 50, VWAP)
    if (indicators && indicators.length > 0) {
      const sortedInds = [...indicators].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      );

      const addLine = (key: keyof IndicatorData, color: string, name: string) => {
        if (!activeOverlays.includes(name)) return;
        const lineData: LineData[] = [];
        const seen = new Set<number>();
        for (const ind of sortedInds) {
          const val = ind[key];
          if (typeof val === 'number' && !isNaN(val)) {
            const t = Math.floor(new Date(ind.date).getTime() / 1000) as UTCTimestamp;
            if (!seen.has(t)) {
              seen.add(t);
              lineData.push({ time: t, value: val });
            }
          }
        }
        if (lineData.length > 0) {
          const series = chart.addSeries(LineSeries, {
            color,
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          series.setData(lineData);
        }
      };

      addLine('ema_9', '#06b6d4', 'EMA_9');
      addLine('ema_21', '#f97316', 'EMA_21');
      addLine('sma_50', '#a855f7', 'SMA_50');
      addLine('vwap', '#eab308', 'VWAP');
    }

    // Subscribe to crosshair move for HUD
    chart.subscribeCrosshairMove((param) => {
      if (!param || !param.time || !param.point) {
        if (lastBarRef.current) {
          const last = lastBarRef.current;
          setHoveredData({
            open: last.open,
            high: last.high,
            low: last.low,
            close: last.close,
            volume: lastVolumeRef.current,
            date: new Date((last.time as number) * 1000).toLocaleString('en-IN', {
              timeZone: 'Asia/Kolkata',
              month: 'short',
              day: 'numeric',
              hour: interval !== '1d' ? '2-digit' : undefined,
              minute: interval !== '1d' ? '2-digit' : undefined,
            }),
          });
        }
        return;
      }

      const matchBar = bars.find(
        (b) => Math.floor(new Date(b.date).getTime() / 1000) === (param.time as number),
      );
      if (matchBar) {
        setHoveredData({
          open: matchBar.open,
          high: matchBar.high,
          low: matchBar.low,
          close: matchBar.close,
          volume: matchBar.volume,
          date: new Date(matchBar.date).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            month: 'short',
            day: 'numeric',
            hour: interval !== '1d' ? '2-digit' : undefined,
            minute: interval !== '1d' ? '2-digit' : undefined,
          }),
        });
      }
    });

    if (rangeRef.current) chart.timeScale().setVisibleLogicalRange(rangeRef.current);
    else chart.timeScale().fitContent();

    // Resize observer
    const handleResize = () => {
      if (container && chart) {
        chart.applyOptions({ width: container.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      rangeRef.current = chart.timeScale().getVisibleLogicalRange();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      areaSeriesRef.current = null;
      livePriceLineRef.current = null;
    };
  }, [chartData, chartType, activeOverlays, indicators, interval, bars]);

  if (loading && (!bars || bars.length === 0)) {
    return <Skeleton className="w-full h-[460px] rounded-2xl" />;
  }

  const isGreen = hoveredData ? hoveredData.close >= hoveredData.open : true;

  return (
    <div className="bg-card border border-border/70 rounded-2xl p-2 sm:p-4 shadow-sm">
      {/* Top Controls & Period/Interval Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-2 sm:mb-3 pb-2 sm:pb-3 border-b border-border/40">
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <span className="text-[10px] sm:text-xs font-bold text-muted-foreground sm:mr-1 uppercase tracking-wider">
            Period:
          </span>
          {PERIODS.map((p) => (
            <Button
              key={p}
              variant={period === p ? 'default' : 'outline'}
              size="sm"
              className="h-7 px-1.5 sm:px-2.5 text-xs font-semibold"
              onClick={() => onPeriodChange(p)}
            >
              {p.toUpperCase()}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <span className="text-[10px] sm:text-xs font-bold text-muted-foreground sm:mr-1 uppercase tracking-wider">
            Interval:
          </span>
          {INTERVALS.map((i) => (
            <Button
              key={i}
              disabled={
                (i === '1m' && !['1d', '5d'].includes(period)) ||
                (['5m', '15m'].includes(i) && !['1d', '5d', '1mo'].includes(period)) ||
                (i === '1h' && period === '5y') ||
                (i === '1d' && period === '1d')
              }
              variant={interval === i ? 'default' : 'outline'}
              size="sm"
              className="h-7 px-1.5 sm:px-2.5 text-xs font-semibold"
              onClick={() => onIntervalChange(i)}
            >
              {i}
            </Button>
          ))}

          {/* Chart Type Toggle */}
          <div className="flex items-center gap-1 sm:ml-2 bg-secondary/50 p-0.5 rounded-lg border border-border/40">
            <button
              type="button"
              onClick={() => setChartType('candles')}
              className={`flex gap-1 items-center px-1 sm:px-2 py-1 text-xs rounded font-medium transition-colors ${
                chartType === 'candles'
                  ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CandlestickChart size={14} />
              <span className="sr-only sm:not-sr-only">Candles</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={`flex gap-1 items-center px-1 sm:px-2 py-1 text-xs rounded font-medium transition-colors ${
                chartType === 'area'
                  ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ChartArea size={14} />
              <span className="sr-only sm:not-sr-only">Area</span>
            </button>
          </div>
        </div>
      </div>

      {/* TradingView OHLCV Floating HUD Bar + Live Price Tick Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-1 mb-2">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          {/* Real-time Ticking Price Pill with Visual Pulse & Up/Down Flash */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono font-black text-xs sm:text-sm transition-all duration-300 ${
              priceFlash === 'up'
                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400 shadow-[0_0_12px_rgba(34,197,94,0.4)] scale-105'
                : priceFlash === 'down'
                  ? 'bg-rose-500/25 text-rose-300 border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.4)] scale-105'
                  : 'bg-secondary/60 text-foreground border-border/60'
            }`}
            title="Latest quote"
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`${feedLabel === 'Live' ? 'animate-ping' : 'hidden'} absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  (dayChange ?? 0) >= 0 ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  (dayChange ?? 0) >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
            </span>
            <span>{currentPrice ? formatINR(currentPrice) : '—'}</span>
            {dayChange !== undefined && (
              <span
                className={`text-[10px] sm:text-[11px] font-bold ${dayChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
              >
                {dayChange >= 0 ? '+' : ''}
                {formatINR(dayChange)} (
                {dayChangePct !== undefined ? `${dayChangePct >= 0 ? '+' : ''}${dayChangePct}%` : ''})
              </span>
            )}
          </div>

          {hoveredData ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-muted-foreground text-[11px] sm:text-xs">
              <span>{hoveredData.date}</span>
              <span>
                O: <b className="text-foreground">{formatINR(hoveredData.open)}</b>
              </span>
              <span>
                H: <b className="text-emerald-400">{formatINR(hoveredData.high)}</b>
              </span>
              <span>
                L: <b className="text-rose-400">{formatINR(hoveredData.low)}</b>
              </span>
              <span>
                C:{' '}
                <b className={isGreen ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                  {formatINR(hoveredData.close)}
                </b>
              </span>
              <span className="hidden sm:inline">
                Vol: <b className="text-foreground">{formatNumber(hoveredData.volume)}</b>
              </span>
            </div>
          ) : (
            <div className="text-muted-foreground">Candle data unavailable</div>
          )}
        </div>

        {/* Indicators Overlay Chips */}
        <div className="flex items-center gap-1.5">
          {['EMA_9', 'EMA_21', 'SMA_50', 'VWAP'].map((item, i) => (
            <button
              type="button"
              key={item}
              aria-pressed={activeOverlays.includes(item)}
              className={
                'rounded-lg py-1 px-2 border text-[10px] font-semibold transition-colors ' +
                (activeOverlays.includes(item) ? 'bg-secondary text-white' : 'text-muted-foreground')
              }
              style={{
                borderColor: activeOverlays.includes(item)
                  ? ['#06b6d4', '#f97316', '#a855f7', '#eab308'][i]
                  : undefined,
              }}
              onClick={() => toggleOverlay(item)}
            >
              {item.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* TradingView Chart Canvas Container */}
      <div className="relative w-full h-[420px] rounded-xl overflow-hidden bg-background/40">
        <div ref={chartContainerRef} className="w-full h-full" />
        {!bars.length && (
          <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground text-center p-5">
            No candles for this range. Try another period or retry above.
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground px-1">
        <span>Yahoo candles · Zoom or drag to explore</span>
        <span className="flex items-center gap-1 font-semibold text-primary">
          <Zap className="h-3 w-3 text-emerald-400 fill-emerald-400" /> {feedLabel} · IST
        </span>
      </div>
    </div>
  );
}
