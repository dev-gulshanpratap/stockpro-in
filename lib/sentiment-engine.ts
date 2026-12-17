import { INDIAN_STOCKS } from './stocks-db';
import type { SentimentResponse, NewsArticle } from './types';
import { normalizeTicker } from './yahoo-service';

const POSITIVE_WORDS = [
  'profit',
  'surge',
  'rally',
  'jump',
  'gain',
  'growth',
  'rise',
  'record',
  'high',
  'bull',
  'upgrade',
  'beat',
  'strong',
  'outperform',
  'expansion',
  'dividend',
  'order',
  'deal',
  'revenue',
  'win',
  'soar',
];

const NEGATIVE_WORDS = [
  'loss',
  'drop',
  'slump',
  'fall',
  'crash',
  'decline',
  'down',
  'miss',
  'cut',
  'downgrade',
  'weak',
  'plunge',
  'probe',
  'penalty',
  'debt',
  'investigation',
  'scam',
  'fraud',
  'layoff',
  'selloff',
  'bear',
];

function scoreHeadline(title: string): number {
  const words = title.toLowerCase().split(/\W+/);
  let score = 0;
  for (const w of words) {
    if (POSITIVE_WORDS.includes(w)) score += 0.25;
    if (NEGATIVE_WORDS.includes(w)) score -= 0.3;
  }
  return Math.max(-1, Math.min(1, Math.round(score * 100) / 100));
}

export function relevantHeadline(sym: string, title: string, tags: unknown) {
  const clean = (v: string) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const line = ' ' + clean(title) + ' ';
  if (sym === 'RELIANCE.NS' && /reliance\s*\(rs\)/i.test(title)) return false;
  if (Array.isArray(tags) && tags.length) return tags.includes(sym);
  const name = INDIAN_STOCKS.find((x) => x.symbol === sym)?.name;
  const alias: Record<string, string[]> = {
    'RELIANCE.NS': ['Reliance Industries', 'RIL', 'Jio Platforms'],
    'ETERNAL.NS': ['Eternal Ltd', 'Zomato', 'Blinkit'],
    'TCS.NS': ['Tata Consultancy Services', 'TCS'],
  };
  const words = alias[sym] ?? [name ?? '', sym.replace(/\.(NS|BO)$/, '')];
  return words.some((w) => clean(w).length >= 3 && line.includes(' ' + clean(w) + ' '));
}

export async function getStockSentiment(ticker: string): Promise<SentimentResponse> {
  const sym = normalizeTicker(ticker);
  const cleanName = sym;
  const seen = new Set<string>();

  const articles: NewsArticle[] = [];
  let totalScore = 0;

  try {
    const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(cleanName)}&quotesCount=0&newsCount=12`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 300 },
    });

    if (!res.ok) throw Error('News unavailable');
    if (res.ok) {
      const data = await res.json();
      for (const item of data.news || []) {
        const title = item.title;
        if (
          typeof title !== 'string' ||
          !relevantHeadline(sym, title, item.relatedTickers) ||
          !/^https?:\/\//.test(item.link)
        )
          continue;
        const key = title.toLowerCase().replace(/\W/g, '');
        if (
          seen.has(key) ||
          articles.length >= 10 ||
          !Number.isFinite(item.providerPublishTime) ||
          Math.abs(Date.now() - item.providerPublishTime * 1000) > 14 * 86400000
        )
          continue;
        seen.add(key);

        const score = scoreHeadline(title);
        totalScore += score;

        const sentLabel = score > 0.1 ? 'POSITIVE' : score < -0.1 ? 'NEGATIVE' : 'NEUTRAL';
        let pubTime = new Date().toISOString();
        if (item.providerPublishTime) {
          pubTime = new Date(item.providerPublishTime * 1000).toISOString();
        }

        articles.push({
          title,
          source: item.publisher || 'Yahoo Finance',
          url: item.link || '#',
          published: pubTime,
          sentiment_score: score,
          sentiment_label: sentLabel,
        });
      }
    }
  } catch (e) {
    throw Error('News unavailable');
  }

  const count = articles.length || 1;
  const overallScore = Math.round((totalScore / count) * 100) / 100;
  const overallLabel = overallScore > 0.1 ? 'BULLISH' : overallScore < -0.1 ? 'BEARISH' : 'NEUTRAL';

  return {
    symbol: sym,
    overall_score: overallScore,
    overall_label: articles.length ? overallLabel : 'UNAVAILABLE',
    articles: articles.slice(0, 10),
  };
}
