'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { PencilRuler, Minus, TrendingUp, Square, Layers, Undo2, Redo2, X } from 'lucide-react';
import type { IChartApi, ISeriesApi, ISeriesPrimitive, Time, UTCTimestamp } from 'lightweight-charts';

const tools = [
  ['level', 'Price level', Minus],
  ['trend', 'Trend line', TrendingUp],
  ['zone', 'Price zone', Square],
  ['fib', 'Fibonacci', Layers],
] as const;
type Tool = (typeof tools)[number][0];
type Point = { time: number; price: number };
type Mark = { tool: Tool; a: Point; b: Point };
type Series = ISeriesApi<'Candlestick'> | ISeriesApi<'Area'>;
const valid = (pt: Point) =>
  pt && Number.isFinite(pt.time) && pt.time > 0 && Number.isFinite(pt.price) && pt.price > 0;

export function useDrawings(symbol: string, interval: string) {
  const key = 'sp_draw_31:' + symbol + ':' + interval;
  const [open, show] = useState(false),
    [tool, choose] = useState<Tool | null>(null),
    [anchor, start] = useState<Point | null>(null);
  const [marks, set] = useState<Mark[]>([]),
    [redo, revert] = useState<Mark[]>([]);
  const [warning, warn] = useState('');
  const api = useRef<{ chart: IChartApi; series: Series; paint: () => void } | null>(null);
  const drawing = useRef<Mark[]>([]),
    preview = useRef<Mark | null>(null);
  const cancel = useCallback(() => {
    start(null);
    choose(null);
    preview.current = null;
    api.current?.paint();
  }, []);
  useEffect(() => {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(rows)) throw Error();
      set(rows.filter((m) => m && valid(m.a) && valid(m.b) && tools.some((t) => t[0] === m.tool)).slice(-40));
    } catch {
      warn('Could not load saved drawings.');
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [key, cancel]);
  useEffect(() => {
    drawing.current = marks;
    api.current?.paint();
  }, [marks]);
  function save(next: Mark[]) {
    set(next);
    cancel();
    try {
      localStorage.setItem(key, JSON.stringify(next));
      warn('');
    } catch {
      warn('Drawings will last for this session only.');
    }
  }
  // A chart primitive uses the series price transform on every redraw, including resizes and zoom.
  const attach = useCallback((chart: IChartApi, series: Series) => {
    const primitive: ISeriesPrimitive<Time> = {
      attached({ requestUpdate }) {
        api.current = { chart, series, paint: requestUpdate };
      },
      detached() {
        if (api.current?.chart === chart) api.current = null;
      },
      paneViews: () => [
        {
          zOrder: () => 'top',
          renderer: () => ({
            draw(target) {
              target.useMediaCoordinateSpace(({ context: c, mediaSize: size }) => {
                const items = preview.current ? [...drawing.current, preview.current] : drawing.current;
                const labels: { x: number; y: number; width: number; title: string; color: string }[] = [];
                const label = (title: string, left: number, baseline: number, color: string) => {
                  const width = c.measureText(title).width + 10;
                  const x = Math.max(1, Math.min(size.width - width - 1, left)),
                    y = baseline - 12;
                  if (
                    y < 0 ||
                    y + 16 > size.height ||
                    labels.some(
                      (other) =>
                        Math.abs(other.y - y) < 17 && other.x < x + width && x < other.x + other.width,
                    )
                  )
                    return;
                  labels.push({ x, y, width, title, color });
                };
                c.font = '600 11px system-ui';
                for (const m of items) {
                  const y = series.priceToCoordinate(m.a.price),
                    v = series.priceToCoordinate(m.b.price);
                  if (y == null || v == null) continue;
                  const x = chart.timeScale().timeToCoordinate(m.a.time as UTCTimestamp);
                  const u = chart.timeScale().timeToCoordinate(m.b.time as UTCTimestamp);
                  if (m.tool !== 'level' && (x == null || u == null)) continue;
                  c.save();
                  const color = { level: '#fac874', trend: '#72dffc', zone: '#a99aff', fib: '#61e3c2' }[
                    m.tool
                  ];
                  c.strokeStyle = color;
                  c.fillStyle = color;
                  c.lineWidth = 1.6;
                  c.font = '600 11px system-ui';
                  if (m === preview.current) c.setLineDash([5, 3]);
                  const line = (a: number, b: number, d: number, e: number) => {
                    c.beginPath();
                    c.moveTo(a, b);
                    c.lineTo(d, e);
                    c.stroke();
                  };
                  if (m.tool === 'level') {
                    line(0, y, size.width, y);
                    label('₹' + m.a.price.toFixed(2), 5, y - 4, color);
                  } else if (x != null && u != null) {
                    if (m.tool === 'trend') line(x, y, u, v);
                    if (m.tool === 'zone') {
                      c.fillStyle = '#a99aff25';
                      c.fillRect(x, y, u - x, v - y);
                      c.strokeRect(x, y, u - x, v - y);
                      c.fillStyle = color;
                    }
                    if (m.tool === 'fib') {
                      c.lineWidth = 1;
                      for (const r of [0, 1, 0.5, 0.236, 0.786, 0.382, 0.618]) {
                        const yy = v + (y - v) * r;
                        line(x, yy, u, yy);
                        if (Math.abs(y - v) < 5 || Math.max(x, u) < 0 || Math.min(x, u) > size.width)
                          continue;
                        label(
                          (r * 100).toFixed(1) + '%  ' + (m.b.price + (m.a.price - m.b.price) * r).toFixed(2),
                          Math.min(x, u) + 5,
                          yy - 4,
                          color,
                        );
                      }
                    }
                    for (const [a, b] of [
                      [x, y],
                      [u, v],
                    ]) {
                      c.beginPath();
                      c.arc(a, b, 3.6, 0, Math.PI * 2);
                      c.fill();
                    }
                  }
                  c.restore();
                }
                c.save();
                for (const l of labels) {
                  c.fillStyle = '#101626f5';
                  c.fillRect(l.x, l.y, l.width, 16);
                  c.fillStyle = l.color;
                  c.fillText(l.title, l.x + 5, l.y + 12);
                }
                c.restore();
              });
            },
          }),
        },
      ],
    };
    series.attachPrimitive(primitive);
  }, []);
  function point(e: React.PointerEvent<HTMLDivElement>) {
    const a = api.current;
    if (!a || !tool) return null;
    const rect = e.currentTarget.getBoundingClientRect();
    const time = a.chart.timeScale().coordinateToTime(e.clientX - rect.left);
    const price = a.series.coordinateToPrice(e.clientY - rect.top);
    if (!price || typeof time !== 'number' || price <= 0) return null;
    return { time, price: Math.round(price * 100) / 100 };
  }
  const overlay = tool ? (
    <div
      className="draw-hit"
      aria-label="Drawing surface"
      onPointerMove={(e) => {
        const b = point(e);
        if (!b) return;
        preview.current = { tool, a: anchor || b, b };
        api.current?.paint();
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        const b = point(e);
        if (!b) {
          warn('Choose a price above a visible candle.');
          return;
        }
        if (!anchor && tool !== 'level') {
          start(b);
          preview.current = { tool, a: b, b };
          api.current?.paint();
          return;
        }
        if (anchor && anchor.time === b.time) {
          warn('Choose a different candle for the end point.');
          return;
        }
        save([...marks, { tool, a: anchor || b, b }]);
        revert([]);
      }}
    />
  ) : null;
  return {
    attach,
    overlay,
    button: (
      <button
        aria-label="Drawing tools"
        title="Drawing tools"
        aria-pressed={open}
        onClick={() => {
          cancel();
          show(!open);
        }}
      >
        <PencilRuler size={16} />
      </button>
    ),
    toolbar: open ? (
      <section className="draw-tools" aria-label="Chart drawings">
        <div>
          {tools.map(([id, label, Icon]) => (
            <button
              key={id}
              disabled={marks.length >= 40}
              aria-pressed={tool === id}
              onClick={() => {
                cancel();
                warn('');
                if (id !== tool) choose(id);
              }}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
          <button
            aria-label="Undo drawing"
            title="Undo drawing"
            disabled={!marks.length}
            onClick={() => {
              revert([...redo, marks.at(-1)!]);
              save(marks.slice(0, -1));
            }}
          >
            <Undo2 size={16} />
          </button>
          <button
            aria-label="Redo drawing"
            title="Redo drawing"
            disabled={!redo.length}
            onClick={() => {
              save([...marks, redo.at(-1)!]);
              revert(redo.slice(0, -1));
            }}
          >
            <Redo2 size={16} />
          </button>
          {tool && (
            <button onClick={cancel}>
              <X size={15} />
              Cancel
            </button>
          )}
        </div>
        <p role="status">
          {warning ||
            (tool
              ? tool === 'level'
                ? 'Tap once for a horizontal level.'
                : anchor
                  ? 'Tap the end point on another candle.'
                  : 'Tap a start point, then an end point.'
              : 'Pan or zoom freely. Drawings are local to this symbol and interval.')}{' '}
          · {marks.length}/40
        </p>
      </section>
    ) : null,
  };
}
