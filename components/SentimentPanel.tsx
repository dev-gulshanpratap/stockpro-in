'use client';

import { SentimentResponse } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Loader2, Newspaper, ExternalLink } from 'lucide-react';

interface SentimentPanelProps {
  sentiment: SentimentResponse | null;
  loading: boolean;
  onAnalyze: () => void;
}

export function SentimentPanel({ sentiment, loading, onAnalyze }: SentimentPanelProps) {
  if (loading) {
    return (
      <Card className="h-full flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Analyzing latest news headlines...</p>
        </div>
      </Card>
    );
  }

  if (!sentiment) {
    return (
      <Card className="h-full flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <Newspaper className="h-12 w-12 text-muted-foreground opacity-50" />
          <div>
            <h3 className="font-semibold mb-1">News Sentiment Analysis</h3>
            <p className="text-xs text-muted-foreground mb-4 max-w-[250px]">
              Scan recent headlines to determine market sentiment.
            </p>
          </div>
          <Button onClick={onAnalyze} variant="outline" size="sm">
            Analyze News
          </Button>
        </div>
      </Card>
    );
  }

  const getScoreColor = (score: number) => {
    if (score > 0.2) return 'text-green-500';
    if (score < -0.2) return 'text-red-500';
    return 'text-yellow-500';
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Newspaper className="h-4 w-4" /> News Sentiment
            </CardTitle>
            <CardDescription>
              Based on {sentiment.articles.length} matched headlines · {sentiment.feeds?.join(' + ')} ·
              keyword scoring
            </CardDescription>
          </div>
          {sentiment.articles.length > 0 && (
            <div className="text-right">
              <div className={`text-2xl font-black ${getScoreColor(sentiment.overall_score)}`}>
                {sentiment.overall_score > 0 ? '+' : ''}
                {sentiment.overall_score.toFixed(2)}
              </div>
              <Badge variant="outline" className="text-[10px] uppercase">
                {sentiment.overall_label}
              </Badge>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto max-h-[300px] pr-2 space-y-3">
        {sentiment.articles.map((article, i) => (
          <div key={i} className="border-b last:border-0 pb-3 last:pb-0">
            <a href={article.url} target="_blank" rel="noopener noreferrer" className="group block">
              <h4 className="text-sm font-medium group-hover:text-primary transition-colors flex items-start justify-between gap-2">
                <span className="line-clamp-2">{article.title}</span>
                <ExternalLink className="h-3 w-3 flex-shrink-0 opacity-0 group-hover:opacity-100 mt-1" />
              </h4>
            </a>
            <div className="flex justify-between items-center mt-2">
              <span className="text-[10px] text-muted-foreground">
                {article.source} • {new Date(article.published).toLocaleDateString()}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getScoreColor(article.sentiment_score)} bg-muted`}
              >
                {article.sentiment_label}
              </span>
            </div>
          </div>
        ))}
        {sentiment.articles.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No matching headlines in the available feeds (up to 14 days). Sentiment unavailable.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
