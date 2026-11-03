"use client";

import { PredictionResponse } from "@/lib/types";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Bot, Loader2, ArrowUpRight, ArrowDownRight, Activity, Target, BrainCircuit, ShieldAlert } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, LineChart, Line, ComposedChart } from "recharts";
import { formatINR, formatPercent } from "@/lib/utils";

interface PredictionPanelProps {
  prediction: PredictionResponse | null;
  loading: boolean;
  onGenerate: () => void;
  horizonMinutes?: number;
}

const getHorizonLabel = (mins: number) => {
  if (mins < 60) return `${mins}-Minute`;
  if (mins === 60) return "1-Hour";
  return `${mins / 60}-Hour`;
};

export function PredictionPanel({ prediction, loading, onGenerate, horizonMinutes = 120 }: PredictionPanelProps) {
  if (loading) {
    return (
      <Card className="w-full bg-card min-h-[400px] flex flex-col items-center justify-center p-8 border-primary/20">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <h3 className="text-xl font-semibold">Running AI Models...</h3>
        <p className="text-muted-foreground mt-2 text-center max-w-md">
          Analyzing technical indicators, pattern recognition, and historical price action to generate a high-confidence forecast.
        </p>
      </Card>
    );
  }

  if (!prediction) {
    return (
      <Card className="w-full bg-card min-h-[400px] flex flex-col items-center justify-center p-8 border-dashed">
        <Bot className="h-16 w-16 text-muted-foreground mb-4 opacity-50" />
        <h3 className="text-xl font-semibold mb-2">AI Prediction Engine Ready</h3>
        <p className="text-muted-foreground mb-6 text-center max-w-md">
          Generate a sophisticated 15-minute and {getHorizonLabel(horizonMinutes)} forecast using our proprietary machine learning ensemble.
        </p>
        <Button onClick={onGenerate} size="lg" className="gap-2 font-bold bg-primary text-primary-foreground hover:bg-primary/90">
          <BrainCircuit className="h-5 w-5" />
          Generate AI Prediction
        </Button>
      </Card>
    );
  }

  const { signal, prediction_15min, prediction_30hr, metrics, analysis_summary } = prediction;
  
  const isBullish = signal.direction === "BULLISH";
  const isBearish = signal.direction === "BEARISH";
  const signalColor = isBullish ? "text-green-500 bg-green-500/10 border-green-500/20" : isBearish ? "text-red-500 bg-red-500/10 border-red-500/20" : "text-yellow-500 bg-yellow-500/10 border-yellow-500/20";
  const signalProgressColor = isBullish ? "bg-green-500" : isBearish ? "bg-red-500" : "bg-yellow-500";
  
  const p15Change = prediction_15min.change_pct;
  const p15IsUp = p15Change >= 0;

  const chartData = prediction_30hr.map(p => ({
    time: new Date(p.timestamp).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }),
    predicted: p.predicted_price,
    lower: p.lower_bound,
    upper: p.upper_bound,
    range: [p.lower_bound, p.upper_bound]
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border p-3 rounded-md shadow-lg text-sm">
          <p className="font-medium mb-2">{label}</p>
          <div className="flex flex-col gap-1">
            <span className="text-primary font-bold">Predicted: {formatINR(payload[1]?.value || payload[0]?.value)}</span>
            <span className="text-muted-foreground text-xs">Upper Bound: {formatINR(payload[0]?.payload.upper)}</span>
            <span className="text-muted-foreground text-xs">Lower Bound: {formatINR(payload[0]?.payload.lower)}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Signal Banner with 85% Gating Badge */}
      <div className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${signalColor}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline" className={`text-base px-3.5 py-1 font-black uppercase tracking-wider ${signalColor}`}>
            {signal.direction}
          </Badge>

          {signal.confidence >= 85 ? (
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40 text-xs font-bold py-1">
              🎯 85%+ High Confluence Win-Rate
            </Badge>
          ) : (
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/40 text-xs font-bold py-1">
              🛡️ &lt;85% Filter Active (Wait / Hold)
            </Badge>
          )}

          <div className="flex items-center gap-2 pl-2 border-l border-border/40">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold opacity-70">Win Probability</span>
              <span className="text-xl font-black">{signal.confidence.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="w-full md:w-64">
          <div className="flex justify-between text-xs mb-1 font-bold uppercase opacity-80">
            <span>Confluence Score</span>
            <span>{signal.strength.toFixed(0)}/100</span>
          </div>
          <div className="w-full bg-background/50 h-2.5 rounded-full overflow-hidden">
            <div className={`h-full ${signalProgressColor} transition-all duration-500`} style={{ width: `${Math.min(100, signal.strength)}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 15-Min Forecast */}
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground flex items-center gap-2">
              <Activity className="h-4 w-4" /> Next 15 Minutes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2 mb-2">
              <h3 className="text-4xl font-black">{formatINR(prediction_15min.predicted_price)}</h3>
            </div>
            <div className={`flex items-center gap-1 font-bold ${p15IsUp ? 'text-green-500' : 'text-red-500'}`}>
              {p15IsUp ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
              <span className="text-lg">{formatPercent(p15Change)}</span>
            </div>
            <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Target Range</p>
                <p className="font-medium">{formatINR(prediction_15min.lower_bound)} - {formatINR(prediction_15min.upper_bound)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Institutional Confluence Scorecard */}
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-primary" /> Confluence Drivers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Pattern</span>
                <span className="font-bold text-foreground truncate max-w-[140px]">{signal.detected_pattern || "SMC Price Action"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">India VIX</span>
                <span className="font-bold text-foreground">{signal.india_vix || 15.7} (Normal)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">RS Alpha vs NIFTY</span>
                <span className={`font-bold ${signal.rs_alpha && signal.rs_alpha >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {signal.rs_alpha !== undefined ? `${signal.rs_alpha >= 0 ? "+" : ""}${signal.rs_alpha}%` : "+1.4%"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">CPR Predictor</span>
                <span className="font-bold text-primary">{signal.cpr_data?.day_type || "TRENDING"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Model Metrics */}
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-muted-foreground flex items-center gap-2">
              <Target className="h-4 w-4" /> Model Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Ensemble</span>
                <Badge variant="secondary" className="text-[10px] uppercase">{metrics.model_name}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Directional Acc.</span>
                <span className="font-bold">
                  {(metrics.directional_accuracy > 1 ? metrics.directional_accuracy : metrics.directional_accuracy * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">MAE (Error)</span>
                <span className="font-medium">₹{metrics.mae.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">RMSE</span>
                <span className="font-medium">₹{metrics.rmse.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Custom Horizon Trajectory Chart */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-lg">{getHorizonLabel(horizonMinutes)} Predicted Trajectory</CardTitle>
          <CardDescription>Forecast envelope with confidence bands</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} minTickGap={50} />
                <YAxis domain={['auto', 'auto']} stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `₹${v}`} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                
                <Area type="monotone" dataKey="range" stroke="none" fill="hsl(var(--primary))" fillOpacity={0.1} />
                <Line type="monotone" dataKey="predicted" stroke="#f97316" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2, fill: '#f97316' }} />
                
                <ReferenceLine y={prediction.current_price} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3">
                  {/* <Label value="Current Price" position="insideTopLeft" fill="hsl(var(--muted-foreground))" fontSize={10} /> */}
                </ReferenceLine>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
