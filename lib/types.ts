export interface SearchResult {
  symbol: string;
  name: string;
  exchange: string;
  sector: string;
}

export interface StockSummary {
  symbol: string;
  name: string;
  currency: string;
  current_price: number;
  previous_close: number;
  day_change: number;
  day_change_pct: number;
  market_cap: number | null;
  pe_ratio: number | null;
  week_52_high: number;
  week_52_low: number;
  volume: number;
  avg_volume: number;
  open_price: number;
  day_high: number;
  day_low: number;
  market_status: string; // "open" | "closed" | "pre-market"
  feed_source?: string;
  quoted_at?: number;
  traded_at?: number;
  stale?: boolean;
  bid_qty?: number;
  ask_qty?: number;
}

export interface OHLCVBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface HistoryResponse {
  source?: string;
  symbol: string;
  period: string;
  interval: string;
  bars: OHLCVBar[];
}

export interface IndicatorData {
  date: string;
  sma_20?: number | null;
  sma_50?: number | null;
  ema_9?: number | null;
  ema_21?: number | null;
  rsi?: number | null;
  macd?: number | null;
  macd_signal?: number | null;
  macd_histogram?: number | null;
  bb_upper?: number | null;
  bb_middle?: number | null;
  bb_lower?: number | null;
  vwap?: number | null;
  supertrend?: number | null;
  supertrend_direction?: number | null;
}

export interface IndicatorResponse {
  source?: string;
  symbol: string;
  period: string;
  interval: string;
  data: IndicatorData[];
}

export interface StockBundleResponse {
  summary: StockSummary | null;
  history: HistoryResponse;
  indicators: IndicatorResponse;
}

export interface PricePoint {
  timestamp: string;
  predicted_price: number;
  lower_bound: number;
  upper_bound: number;
  change_pct: number;
}

export interface PredictionSignal {
  direction: string; // "BULLISH" | "BEARISH" | "NEUTRAL"
  strength: number;
  confidence: number;
  support_level: number;
  resistance_level: number;
  stop_loss?: number;
  target_1?: number;
  target_2?: number;
  risk_reward_ratio?: string;
  nifty_confluence?: string;
  pcr_signal?: string;
  detected_pattern?: string;
  atr?: number;
  volatility_annualized?: number;
  india_vix?: number;
  vix_regime?: string;
  rs_alpha?: number;
  rs_rating?: string;
  cpr_data?: { pivot: number; tc: number; bc: number; width_pct: number; day_type: string };
  session_phase?: string;
}

export interface ModelMetrics {
  samples: number;
  matches: number;
  raw_mae?: number | null;
  weight?: number;
  validated?: boolean;
  baseline_mae?: number | null;
  coverage?: number | null;
  mae: number | null;
  rmse: number | null;
  directional_accuracy: number | null;
  model_name: string;
}

export interface PredictionResponse {
  source?: string;
  symbol: string;
  current_price: number;
  horizon_minutes: number;
  as_of: string;
  history_only: boolean;
  trajectory: PricePoint[];
  signal: PredictionSignal;
  metrics: ModelMetrics;
  analysis_summary: string;
  generated_at: string;
}

export interface NewsArticle {
  match?: 'direct' | 'related';
  title: string;
  source: string;
  url: string;
  published: string;
  sentiment_score: number;
  sentiment_label: string;
}

export interface SentimentResponse {
  feeds?: string[];
  symbol: string;
  overall_score: number;
  overall_label: string;
  articles: NewsArticle[];
}

export interface BacktestResult {
  symbol: string;
  strategy_return_pct: number;
  buyhold_return_pct: number;
  max_drawdown_pct: number;
  sharpe_ratio: number | null;
  cost_bps: number;
  equity: { date: string; value: number }[];
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  trades: { date: string; type: 'BUY' | 'SELL'; price: number; shares: number; profit?: number }[];
}
