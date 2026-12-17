'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Bell, BellRing, Plus, Trash2, Volume2, VolumeX, CheckCircle, AlertCircle } from 'lucide-react';
import { formatINR } from '@/lib/utils';

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  note: string;
  createdAt: string;
  triggered: boolean;
}

interface PriceAlertsProps {
  symbol: string;
  currentPrice: number;
  active: boolean;
}

// Synthesized clean audio bell via Web Audio API (Zero external audio file dependency)
function playAlertChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    // Pleasant two-tone bell (E5 -> A5)
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(880.0, ctx.currentTime + 0.15);

    osc2.frequency.setValueAtTime(329.63, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(440.0, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(ctx.currentTime + 0.8);
    osc2.stop(ctx.currentTime + 0.8);
  } catch (e) {
    // Audio context may be restricted by autoplay policy
  }
}

export function PriceAlerts({ symbol, currentPrice, active }: PriceAlertsProps) {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [targetPrice, setTargetPrice] = useState<number>(Math.round(currentPrice * 1.02));
  const [note, setNote] = useState<string>('Breakout Target');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activeNotification, setActiveNotification] = useState<string | null>(null);

  const [storageError, failed] = useState(false);
  function persist(rows: PriceAlert[]) {
    try {
      localStorage.setItem('stockprophet_price_alerts', JSON.stringify(rows));
      failed(false);
    } catch {
      failed(true);
    }
  }
  // Load alerts from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const load = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('stockprophet_price_alerts') || '[]');
        if (Array.isArray(saved))
          setAlerts(
            saved.filter(
              (x) =>
                x &&
                typeof x.symbol === 'string' &&
                typeof x.note === 'string' &&
                Number.isFinite(x.targetPrice) &&
                x.targetPrice > 0,
            ),
          );
      } catch (e) {
        failed(true);
      }
    };
    const listen = (e: StorageEvent) => {
      if (e.key === 'stockprophet_price_alerts') load();
    };
    load();
    window.addEventListener('sp-alerts', load);
    window.addEventListener('storage', listen);
    return () => {
      window.removeEventListener('sp-alerts', load);
      window.removeEventListener('storage', listen);
    };
  }, []);

  // Update target default when symbol or price changes
  useEffect(() => {
    setTargetPrice(
      Math.max(0.01, Math.round(100 * currentPrice * (condition === 'ABOVE' ? 1.015 : 0.985)) / 100),
    );
  }, [symbol, condition]);

  // Real-time alert monitor
  useEffect(() => {
    if (!active || !currentPrice || alerts.length === 0) return;

    let hasTriggered = false;
    const updated = alerts.map((a) => {
      if (a.symbol === symbol && !a.triggered) {
        if (a.condition === 'ABOVE' && currentPrice >= a.targetPrice) {
          hasTriggered = true;
          setActiveNotification(`🎯 Alert Triggered: ${symbol} crossed ABOVE ₹${a.targetPrice}! (${a.note})`);
          return { ...a, triggered: true };
        } else if (a.condition === 'BELOW' && currentPrice <= a.targetPrice) {
          hasTriggered = true;
          setActiveNotification(`🛑 Alert Triggered: ${symbol} dropped BELOW ₹${a.targetPrice}! (${a.note})`);
          return { ...a, triggered: true };
        }
      }
      return a;
    });

    if (hasTriggered) {
      const host = document.getElementById('alerts') as HTMLDetailsElement | null;
      if (host) host.open = true;
      if (soundEnabled) playAlertChime();
      setAlerts(updated);
      persist(updated);
    }
  }, [currentPrice, symbol, alerts, soundEnabled, active]);

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) return;

    const newAlert: PriceAlert = {
      id: 'ALT-' + Date.now(),
      symbol,
      condition,
      targetPrice,
      note: note.trim() || (condition === 'ABOVE' ? 'Breakout Target' : 'Stop Loss Guard'),
      createdAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      }),
      triggered: false,
    };

    const next = [newAlert, ...alerts];
    setAlerts(next);
    persist(next);
  };

  const handleDeleteAlert = (id: string) => {
    const next = alerts.filter((a) => a.id !== id);
    setAlerts(next);
    persist(next);
  };

  const handleClearTriggered = () => {
    const next = alerts.filter((a) => a.symbol !== symbol || !a.triggered);
    setAlerts(next);
    persist(next);
    setActiveNotification(null);
  };

  const currentSymbolAlerts = alerts.filter((a) => a.symbol === symbol);

  return (
    <Card className="bg-card border-border/80 rounded-2xl shadow-sm mb-6 overflow-hidden">
      {storageError && <p role="alert">Alert storage unavailable. Changes may be lost on reload.</p>}
      {/* Active Trigger Notification Toast Banner */}
      {activeNotification && (
        <div className="bg-emerald-500 text-black px-4 py-3 font-extrabold text-xs flex items-center justify-between animate-bounce">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4" />
            <span>{activeNotification}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveNotification(null)}
            className="px-2 py-0.5 rounded bg-black/20 hover:bg-black/30 text-[10px] uppercase font-black"
          >
            Dismiss
          </button>
        </div>
      )}

      <CardHeader className="pb-3 border-b border-border/50 bg-secondary/20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black uppercase">Price alerts • {symbol}</CardTitle>
              <CardDescription className="text-xs">
                {active
                  ? 'Monitoring while this terminal and stock stay open.'
                  : 'Monitoring paused until a fresh Upstox quote is available.'}
              </CardDescription>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              soundEnabled
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'bg-muted border-border text-muted-foreground'
            }`}
            title={soundEnabled ? 'Mute alert chime' : 'Enable alert chime'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound ON' : 'Muted'}</span>
          </button>
        </div>
      </CardHeader>

      <CardContent className="p-5">
        {/* Create Alert Form */}
        <form
          onSubmit={handleAddAlert}
          className="flex flex-wrap items-end gap-3 mb-5 p-3.5 rounded-xl bg-background border border-border/60"
        >
          <div className="flex-1 min-w-[130px]">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              Trigger Condition
            </label>
            <div className="flex rounded-lg border border-border overflow-hidden p-0.5 bg-secondary/40">
              <button
                type="button"
                onClick={() => setCondition('ABOVE')}
                className={`flex-1 py-1 text-xs font-black rounded-md transition-all ${
                  condition === 'ABOVE' ? 'bg-emerald-500 text-black shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Crosses Above ≥
              </button>
              <button
                type="button"
                onClick={() => setCondition('BELOW')}
                className={`flex-1 py-1 text-xs font-black rounded-md transition-all ${
                  condition === 'BELOW' ? 'bg-rose-500 text-white shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Crosses Below ≤
              </button>
            </div>
          </div>

          <div className="w-36">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              Target Price (₹)
            </label>
            <Input
              type="number"
              min="0.01"
              step="0.01"
              aria-label="Target price"
              value={targetPrice}
              onChange={(e) => setTargetPrice(Number(e.target.value) || 0)}
              className="h-8 text-xs font-black"
              required
            />
          </div>

          <div className="flex-1 min-w-[160px]">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              Note / Trade Reason
            </label>
            <Input
              type="text"
              aria-label="Alert note"
              maxLength={240}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Resistance Breakout / Trailing Stop"
              className="h-8 text-xs font-medium"
            />
          </div>

          <button
            type="submit"
            className="flex items-center gap-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-black text-xs hover:bg-primary/90 transition-all shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Set Alert</span>
          </button>
        </form>

        {/* Alerts List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Active Alerts for {symbol} ({currentSymbolAlerts.length})
            </span>
            {currentSymbolAlerts.some((a) => a.triggered) && (
              <button
                type="button"
                onClick={handleClearTriggered}
                className="text-[10px] font-bold text-muted-foreground hover:text-foreground underline"
              >
                Clear Triggered
              </button>
            )}
          </div>

          {currentSymbolAlerts.length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-3 text-center border rounded-xl border-dashed">
              No active price alerts set for {symbol}. Set a breakout target above to get notified!
            </p>
          ) : (
            <div className="space-y-2">
              {currentSymbolAlerts.map((a) => (
                <div
                  key={a.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all ${
                    a.triggered
                      ? 'bg-muted/40 border-border/40 opacity-70'
                      : 'bg-background border-border/70 hover:border-border'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Badge
                      className={`text-[10px] font-black uppercase px-2 py-0.5 ${
                        a.condition === 'ABOVE'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {a.condition === 'ABOVE' ? '≥ Crosses Above' : '≤ Crosses Below'}
                    </Badge>
                    <span className="text-sm font-black text-foreground">{formatINR(a.targetPrice)}</span>
                    <span className="text-muted-foreground text-[11px] truncate max-w-[200px]">
                      • {a.note}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {a.triggered ? (
                      <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-bold">
                        ✓ Triggered
                      </Badge>
                    ) : (
                      <span className="text-[10px] text-muted-foreground font-medium">Active</span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteAlert(a.id)}
                      className="p-1 rounded-md text-muted-foreground hover:text-rose-400 transition-colors"
                      title="Delete alert"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
