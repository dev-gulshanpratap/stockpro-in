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

import { useDrawings } from './useDrawings';
import { Skeleton } from './ui/skeleton';
import { formatINR, formatNumber } from '@/lib/utils';
import { CandlestickChart, ChartArea, Zap, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import type { OHLCVBar, IndicatorData } from '@/lib/types';

interface TradingViewChartProps {
  symbol: string;
  bars: OHLCVBar[];
  indicators: IndicatorData[];
  loading: boolean;
  period: string;
  interval: string;
  onPeriodChange: (p: string) => void;
  onIntervalChange: (i: string) => void;
  currentPrice?: number;
  feedLabel?: string;
  source?: string;
  dayChange?: number;
  dayChangePct?: number;
}

const PERIODS = ['1d', '5d', '1mo', '3mo', '1y', '5y'];
const INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

export function TradingViewChart({
  symbol,
  bars,
  indicators,
  loading,
  period,
  interval,
  onPeriodChange,
  onIntervalChange,
  currentPrice,
  feedLabel,
  source,
  dayChange,
  dayChangePct,
}: TradingViewChartProps) {
  const pen = useDrawings(symbol, interval);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<ReturnType<ReturnType<IChartApi['timeScale']>['getVisibleLogicalRange']>>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<any>(null);
  const areaSeriesRef = useRef<any>(null);
  const livePriceLineRef = useRef<IPriceLine | null>(null);
  const lastBarRef = useRef<CandlestickData | null>(null);
  const lastVolumeRef = useRef<number>(0);

  const [chartType, setChartType] = useState<'candles' | 'area'>('candles');
  const [large, expand] = useState(false);
  useEffect(() => {
    if (!large) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [large]);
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
        color: b.close >= b.open ? 'rgba(34, 211, 165, 0.34)' : 'rgba(255, 100, 125, 0.35)',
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
          color: isUp ? '#22d3a5' : '#ff647d',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: '',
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
      height: container.clientHeight || 390,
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
        vertLine: { color: '#948bff', width: 1, style: 2 },
        horzLine: { color: '#948bff', width: 1, style: 2 },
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
            ? new Date(t * 1000).toLocaleDateString('en-IN', {
                timeZone: 'Asia/Kolkata',
                day: 'numeric',
                month: 'short',
                ...(period === '5y' ? { year: '2-digit' } : {}),
              })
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
      priceLineVisible: false,
      lastValueVisible: false,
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
        upColor: '#22d3a5',
        downColor: '#ff647d',
        borderVisible: false,
        wickUpColor: '#22d3a5',
        wickDownColor: '#ff647d',
        priceLineVisible: !currentPrice,
        lastValueVisible: !currentPrice,
      });
      candleSeries.setData(chartData.candles);
      candleSeriesRef.current = candleSeries;
      areaSeriesRef.current = null;
    } else {
      const areaSeries = chart.addSeries(AreaSeries, {
        topColor: 'rgba(136, 124, 255, 0.35)',
        bottomColor: 'rgba(136, 124, 255, 0.01)',
        lineColor: '#948bff',
        lineWidth: 2,
        priceLineVisible: !currentPrice,
        lastValueVisible: !currentPrice,
      });
      areaSeries.setData(chartData.area);
      areaSeriesRef.current = areaSeries;
      candleSeriesRef.current = null;
    }

    chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.08, bottom: 0.24 } });
    // Set initial last bar reference
    if (chartData.candles.length > 0) {
      lastBarRef.current = { ...chartData.candles[chartData.candles.length - 1] };
      lastVolumeRef.current = chartData.volume[chartData.volume.length - 1]?.value || 0;
    }

    // Add Live LTP horizontal dotted price line
    const activeSeries = chartType === 'candles' ? candleSeriesRef.current : areaSeriesRef.current;
    if (activeSeries) pen.attach(chart, activeSeries);
    if (activeSeries && currentPrice) {
      try {
        const isUp = dayChange !== undefined ? dayChange >= 0 : true;
        livePriceLineRef.current = activeSeries.createPriceLine({
          price: currentPrice,
          color: isUp ? '#22d3a5' : '#ff647d',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: '',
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

      addLine('ema_9', '#9585ff', 'EMA_9');
      addLine('ema_21', '#ffb455', 'EMA_21');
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
        chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
      }
    };
    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    return () => {
      observer.disconnect();
      rangeRef.current = chart.timeScale().getVisibleLogicalRange();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      areaSeriesRef.current = null;
      livePriceLineRef.current = null;
    };
  }, [chartData, chartType, activeOverlays, indicators, interval, bars, pen.attach, period]);

  if (loading && (!bars || bars.length === 0)) {
    return <Skeleton className="w-full h-[460px] rounded-2xl" />;
  }

  const isGreen = hoveredData ? hoveredData.close >= hoveredData.open : true;

  return (
    <div className={large ? 'plot enlarged' : 'plot'}>
      <div className="plot-tools">
        <div className="periods">
          {PERIODS.map((p) => (
            <button key={p} aria-pressed={p === period} onClick={() => onPeriodChange(p)}>
              {p.replace('mo', 'M').toUpperCase()}
            </button>
          ))}
        </div>
        <div className="tools">
          <select
            aria-label="Candle interval"
            value={interval}
            onChange={(e) => onIntervalChange(e.target.value)}
          >
            {INTERVALS.map((i) => (
              <option
                key={i}
                value={i}
                disabled={
                  (i === '1m' && !['1d', '5d'].includes(period)) ||
                  (['5m', '15m'].includes(i) && !['1d', '5d', '1mo'].includes(period)) ||
                  (i === '1h' && period === '5y') ||
                  (i === '1d' && period === '1d')
                }
              >
                {i}
              </option>
            ))}
          </select>
          <button
            aria-pressed={chartType === 'candles'}
            title="Candles"
            aria-label="Candles"
            onClick={() => setChartType('candles')}
          >
            <CandlestickChart size={17} />
          </button>
          <button
            aria-pressed={chartType === 'area'}
            title="Area"
            aria-label="Area"
            onClick={() => setChartType('area')}
          >
            <ChartArea size={17} />
          </button>
          <button
            title="Reset chart zoom"
            aria-label="Reset chart zoom"
            onClick={() => chartRef.current?.timeScale().fitContent()}
          >
            <RotateCcw size={15} />
          </button>
          {pen.button}
          <button
            title="Expand chart"
            aria-label={large ? 'Exit full chart' : 'Expand chart'}
            onClick={() => expand(!large)}
          >
            {large ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
      {pen.toolbar}
      <div className="ohlc">
        {hoveredData ? (
          <>
            <span>{hoveredData.date}</span>
            {(['open', 'high', 'low', 'close', 'volume'] as const).map((key) => (
              <span key={key}>
                {key === 'volume' ? 'Vol' : key.slice(0, 1).toUpperCase()}{' '}
                <b className={isGreen ? 'gain' : 'loss'}>
                  {key === 'volume' ? formatNumber(hoveredData[key]) : hoveredData[key].toFixed(2)}
                </b>
              </span>
            ))}
          </>
        ) : (
          'Candle data unavailable'
        )}
      </div>
      {/* TradingView Chart Canvas Container */}
      <div className="relative w-full chart-surface overflow-hidden">
        <div ref={chartContainerRef} className="w-full h-full" />
        {pen.overlay}
        {!bars.length && (
          <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground text-center p-5">
            No candles for this range. Try another period or retry above.
          </div>
        )}
      </div>

      <div className="legend">
        <div>
          {['EMA_9', 'EMA_21', 'SMA_50', 'VWAP'].map((item, i) => (
            <button
              key={item}
              aria-pressed={activeOverlays.includes(item)}
              onClick={() => toggleOverlay(item)}
            >
              <i style={{ background: ['#9585ff', '#ffb455', '#c37aff', '#eab308'][i] }} />
              {item === 'VWAP' && interval === '1d' ? 'Range VWAP' : item.replace('_', ' ')}
            </button>
          ))}
        </div>
        <span>{source || 'No'} candles · IST</span>
      </div>
    </div>
  );
}
