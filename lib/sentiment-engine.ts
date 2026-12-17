import { getInstrumentKey, upstoxData } from './upstox-service';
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
  if (
    Array.isArray(tags) &&
    tags.some((t) => typeof t === 'string' && t.replace(/\.(BO|NS)$/, '') === sym.replace(/\.(BO|NS)$/, ''))
  )
    return true;
  if (
    Array.isArray(tags) &&
    tags.length &&
    sym === 'RELIANCE.NS' &&
    !line.includes(' reliance industries ') &&
    !line.includes(' ril ')
  )
    return false;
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
  const key = getInstrumentKey(sym);
  const company = INDIAN_STOCKS.find((x) => x.symbol === sym)?.name || sym;
  const seen = new Set<string>();
  const feeds: string[] = [],
    articles: NewsArticle[] = [];
  const add = (title: unknown, link: unknown, time: number, source: string) => {
    if (
      typeof title !== 'string' ||
      typeof link !== 'string' ||
      !/^https:\/\//i.test(link) ||
      !Number.isFinite(time) ||
      time > Date.now() + 60000 ||
      time < Date.now() - 14 * 86400000
    )
      return;
    const id = title.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, '');
    if (!id || seen.has(id)) return;
    seen.add(id);
    const score = scoreHeadline(title);
    articles.push({
      title,
      source,
      url: link,
      published: new Date(time).toISOString(),
      sentiment_score: score,
      sentiment_label: score > 0.1 ? 'POSITIVE' : score < -0.1 ? 'NEGATIVE' : 'NEUTRAL',
    });
  };
  const yahoo = async (q: string) => {
    const r = await fetch(
      'https://query2.finance.yahoo.com/v1/finance/search?' +
        new URLSearchParams({ q, quotesCount: '0', newsCount: '25' }),
      {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 600 },
      },
    );
    if (!r.ok) return;
    const input = (await r.json()).news;
    if (!Array.isArray(input)) return;
    if (!feeds.includes('Yahoo')) feeds.push('Yahoo');
    for (const item of input)
      if (typeof item?.title === 'string' && relevantHeadline(sym, item.title, item.relatedTickers))
        add(
          item.title,
          item.link,
          item.providerPublishTime * 1000,
          String(item.publisher || 'Yahoo Finance'),
        );
  };
  await Promise.allSettled([
    yahoo(sym),
    ...(company !== sym ? [yahoo(company)] : []),
    (async () => {
      if (!key) return;
      const response = await upstoxData('v2/news', { category: 'instrument_keys', instrument_keys: key });
      const items = response?.[key];
      if (!Array.isArray(items)) return;
      feeds.push('Upstox');
      for (const item of items) add(item?.heading, item?.article_link, item?.published_time, 'Upstox');
    })(),
  ]);
  if (!feeds.length) throw Error('No news services responded');
  const latest = articles.sort((a, b) => b.published.localeCompare(a.published)).slice(0, 12);
  const overallScore =
    Math.round(
      (latest.reduce((sum, item) => sum + item.sentiment_score, 0) / Math.max(1, latest.length)) * 100,
    ) / 100;
  return {
    symbol: sym,
    feeds,
    overall_score: overallScore,
    overall_label: !latest.length
      ? 'UNAVAILABLE'
      : overallScore > 0.1
        ? 'BULLISH'
        : overallScore < -0.1
          ? 'BEARISH'
          : 'NEUTRAL',
    articles: latest,
  };
}
