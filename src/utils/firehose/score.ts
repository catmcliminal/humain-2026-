/**
 * Firehose filtering and scoring. The rules are carried over unchanged from
 * the standalone app. The one structural change: the app scored everything in
 * the browser on each visit, so recency was always current. Here the refresh
 * stores the parts that don't change between refreshes (tier and cross-source
 * velocity) and recency is worked out again on every request, so the feed
 * still ages between refreshes exactly as it did before.
 */
import { AI_KEYWORDS, SOURCES, TIER_SCORES, TOPICS } from '../../data/firehose';
import type { RawItem } from './rss';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Word-boundary AI filter, so 'ai' doesn't match 'main', 'said', 'brain'.
const AI_REGEXES = AI_KEYWORDS.map((kw) => new RegExp(`\\b${esc(kw)}\\b`, 'i'));

export function isAIRelated(item: Pick<RawItem, 'title' | 'description' | 'alwaysAI'>): boolean {
  if (item.alwaysAI) return true;
  const text = `${item.title} ${item.description || ''}`;
  return AI_REGEXES.some((re) => re.test(text));
}

export function getTopics(item: Pick<RawItem, 'title' | 'description' | 'categories'>): string[] {
  const text = `${item.title} ${item.description} ${(item.categories || []).join(' ')}`.toLowerCase();
  return TOPICS.filter(
    (t) =>
      t.id !== 'all' &&
      t.keywords.some((kw) => {
        // Word boundaries for short or ambiguous keywords, substring for phrases.
        if (kw.length <= 4 || kw === 'gpt' || kw === 'llm' || kw === 'gpu') {
          return new RegExp(`\\b${esc(kw)}\\b`).test(text);
        }
        return text.includes(kw);
      }),
  ).map((t) => t.id);
}

export function recencyScore(pubDate: number, now = Date.now()): number {
  const ageHours = (now - pubDate) / 3600000;
  return Math.max(0, 50 - ageHours * 2);
}

export function tierScore(sourceName: string): number {
  const source = SOURCES.find((s) => s.name === sourceName);
  return source ? TIER_SCORES[source.tier] : 5;
}

/** Cross-source velocity: how many other sources carry a story with an overlapping long word in the title. */
export function velocityScore(item: RawItem, all: RawItem[]): number {
  const titleWords = item.title.toLowerCase().split(' ').filter((w) => w.length > 5);
  const crossSource = all.filter((other) => {
    if (other.id === item.id || other.source === item.source) return false;
    const otherWords = other.title.toLowerCase();
    return titleWords.some((w) => otherWords.includes(w));
  }).length;
  return Math.min(20, crossSource * 7);
}

/** trendingScore from the app: recency + tier + velocity, rounded. */
export function trendingScore(pubDate: number, tier: number, velocity: number, now = Date.now()): number {
  return Math.round(recencyScore(pubDate, now) + tier + velocity);
}

/** Submission scoring from the app: partner counts as tier 2 (40), submitted as tier 3 (30). */
export function submissionScore(submittedAt: number, type: 'partner' | 'submitted', now = Date.now()): number {
  return Math.round(recencyScore(submittedAt, now) + (type === 'partner' ? 40 : 30));
}
