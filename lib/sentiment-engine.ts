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

const normalizeText = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const alias: Record<string, string[]> = {
  RELIANCE: ['Reliance Industries', 'RIL', 'Jio Platforms', 'Reliance Retail'],
  ETERNAL: ['Eternal Ltd', 'Zomato', 'Blinkit'],
  TCS: ['Tata Consultancy Services', 'TCS'],
  INFY: ['Infosys', 'INFY'],
  HDFCBANK: ['HDFC Bank', 'HDFCBANK'],
  SBIN: ['State Bank of India', 'SBI', 'SBIN'],
  'M&M': ['Mahindra and Mahindra', 'Mahindra & Mahindra', 'M&M'],
  HAL: ['Hindustan Aeronautics', 'HAL'],
  ITC: ['ITC Ltd', 'ITC'],
  LT: ['Larsen and Toubro', 'Larsen & Toubro', 'L&T'],
};
export function classifyHeadline(sym: string, title: string, tags: unknown, providerTagged = false) {
  const ticker = sym.replace(/\.(BO|NS)$/, '');
  const text = ' ' + normalizeText(title) + ' ';
  const name = INDIAN_STOCKS.find((x) => x.symbol === sym || x.symbol === ticker + '.NS')?.name?.split(
    ' (',
  )[0];
  if (
    ticker === 'RELIANCE' &&
    /reliance\s*(?:\(rs\)|power|infra|capital|communications|home finance|naval)/i.test(title) &&
    !text.includes(' reliance industries ')
  )
    return null;
  const tagged =
    providerTagged ||
    (Array.isArray(tags) &&
      tags.some((t) => typeof t === 'string' && t.toUpperCase().replace(/\.(BO|NS)$/, '') === ticker));
  const words = alias[ticker] ?? [name ?? '', ticker];
  const direct = words.some((w) => {
    const t = normalizeText(w);
    if (t.length < 3 || !text.includes(' ' + t + ' ')) return false;
    if (
      [
        'idea',
        'yes',
        'power',
        'bank',
        'policy',
        'indian',
        'oil',
        'national',
        'pay',
        'rain',
        'team',
        'zone',
        'sun',
        'star',
        'route',
        'angel',
        'target',
        'green',
        'trend',
        'capital',
        'first',
        'india',
        'time',
        'central',
        'gold',
        'blue',
        'business',
        'force',
      ].includes(t)
    )
      return tagged && title.includes(w.toUpperCase());
    return true;
  });
  if (!direct) return tagged ? 'related' : null;
  // A long round-up can mention the company but score unrelated price moves.
  const roundup =
    /stocks to watch|market wrap|top gainers|top losers|stocks in focus|market today|gainers and losers/i.test(
      title,
    );
  return roundup ? 'related' : 'direct';
}
export function relevantHeadline(sym: string, title: string, tags: unknown) {
  return !!classifyHeadline(sym, title, tags);
}
export async function getStockSentiment(ticker: string): Promise<SentimentResponse> {
  const sym = normalizeTicker(ticker);
  const key = getInstrumentKey(sym);
  const company = INDIAN_STOCKS.find((x) => x.symbol === sym)?.name || sym;
  const seen = new Map<string, NewsArticle>();
  const feeds: string[] = [],
    articles: NewsArticle[] = [];
  const add = (
    title: unknown,
    link: unknown,
    time: number,
    source: string,
    tags: unknown = undefined,
    tagged = false,
  ) => {
    if (
      typeof title !== 'string' ||
      typeof link !== 'string' ||
      !/^https:\/\//i.test(link) ||
      !Number.isFinite(time) ||
      time > Date.now() + 60000 ||
      time < Date.now() - 14 * 86400000
    )
      return;
    const match = classifyHeadline(sym, title, tags, tagged);
    if (!match) return;
    const id = title.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, '');
    if (!id || seen.has(id)) return;
    const score = scoreHeadline(title);
    const article: NewsArticle = {
      title,
      match,
      source,
      url: link,
      published: new Date(time).toISOString(),
      sentiment_score: score,
      sentiment_label: score > 0.1 ? 'POSITIVE' : score < -0.1 ? 'NEGATIVE' : 'NEUTRAL',
    };
    seen.set(id, article);
    articles.push(article);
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
          item.relatedTickers,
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
      for (const item of items)
        add(item?.heading, item?.article_link, item?.published_time, 'Upstox', undefined, true);
    })(),
  ]);
  if (!feeds.length) throw Error('No news services responded');
  const latest = articles
    .sort(
      (a, b) =>
        Number(b.match === 'direct') - Number(a.match === 'direct') || b.published.localeCompare(a.published),
    )
    .slice(0, 24);
  const focused = latest.filter((a) => a.match === 'direct');
  const overallScore =
    Math.round(
      (focused.reduce((sum, item) => sum + item.sentiment_score, 0) / Math.max(1, focused.length)) * 100,
    ) / 100;
  return {
    symbol: sym,
    feeds,
    overall_score: overallScore,
    overall_label: !focused.length
      ? 'UNAVAILABLE'
      : overallScore > 0.1
        ? 'BULLISH'
        : overallScore < -0.1
          ? 'BEARISH'
          : 'NEUTRAL',
    articles: latest,
  };
}
