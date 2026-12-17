# 📈 StockProphet India (stockpro-in)

> **AI-Powered NSE/BSE Trading Terminal & Institutional Quant Prediction Engine**  
> Live Production URL: **[https://stockpro-in.vercel.app](https://stockpro-in.vercel.app)**

![StockProphet India Banner](https://img.shields.io/badge/Status-Live%20in%20Production-success?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)
![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel)

---

## 🚀 Key Highlights & Features

### 1. ⚡ Real-Time Upstox Market Feed & Tick Sync
- Sub-second exchange quotes directly through **Upstox Market Quotes v2 API**.
- Covers over **19,700+ NSE & BSE instruments** mapped via official ISIN reference lookup.
- **TradingView Canvas Engine** with in-place candlestick tick updates, dynamic horizontal live price line (`⚡ LIVE`), and visual green/red HUD pulse.

### 2. 🧠 Institutional Quant Prediction Engine V3 (14 Pillars)
- **85%+ Win-Probability Confluence Gate**:
  - Supertrend + Trend Template (EMA 9/21/50/200)
  - Wyckoff Volume Spread Analysis (VSA)
  - Smart Money Concepts (SMC) & Multi-candle reversal patterns
  - India VIX Regime Filter (`^INDIAVIX`)
  - Sector & Stock Relative Strength (RS Alpha vs NIFTY 50)
  - Time-of-Day Session Liquidity Curve (ORB, Lunch Trap, Power Hour)
  - Central Pivot Range (CPR) Day Predictor (Trending vs Sideways)
  - True ATR Volatility Cones & 1:2 Risk-Reward Institutional Targets

### 3. 📊 Interactive Terminal & Trading Tools
- **Live Order Book Pressure Bar**: Real-time buyer vs seller volume dominance meter.
- **52-Week High/Low Interactive Visual Range Slider**: Color gradient position indicator.
- **Top 8 Blue-Chip Quick-Switch Chips**: 1-click access to Reliance, HDFC Bank, TCS, Infosys, ICICI Bank, SBI, Tata Motors, and ITC.
- **Groww-Style Top Indices Bar**: Nifty 50, Sensex, Bank Nifty, FinNifty, Midcap.
- **Multi-Timeframe Technical Speedometer Gauge & Matrix**: 5m, 15m, 1h, and Daily aggregate strength.

### 4. 🧭 Advanced Trading Modules
- **Market Radar**: Institutional Treemap Heatmap across 35 benchmark stocks & 7 sectors, real-time gainers/losers screeners.
- **Options & PCR Insights**: Live Put-Call Ratio (PCR) flow, max pain levels, open interest analysis.
- **Virtual Paper Trading**: Risk-free execution terminal with ₹1,00,000 virtual capital, position tracking, and live P&L.
- **Instant Sharing & Reports**: 1-click direct WhatsApp & Telegram trade setups + printable institutional PDF research reports.
- **Synthesized Audio Price Alerts**: Real-time breakout alerts powered by Web Audio API.

---

## 🛠️ Architecture & Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (Strict typing)
- **Styling**: Tailwind CSS, Radix UI, Lucide Icons
- **Charting**: TradingView Lightweight Charts (`lightweight-charts` v5)
- **Market Data**: Upstox Quotes API + Yahoo Finance Fallback
- **Hosting**: 100% Serverless Edge Architecture on Vercel

---

## 🏁 Getting Started Locally

### 1. Clone the repository
```bash
git clone https://github.com/dev-gulshanpratap/stockpro-in.git
cd stockpro-in
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
Create a `.env.local` file:
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
UPSTOX_ACCESS_TOKEN=your_upstox_analytics_token
```

### 4. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 Author & License
Developed by **Gulshan Pratap** ([GitHub](https://github.com/dev-gulshanpratap)). Released for educational and quantitative research purposes.
