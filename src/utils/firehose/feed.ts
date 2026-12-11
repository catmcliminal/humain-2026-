/**
 * Builds what visitors see from the stored snapshot, curation and
 * submissions. The display rules are the app's, unchanged: weights move a
 * story by WEIGHT_BOOST, hidden stories drop out, approved submissions join
 * the main feed for seven days, and Reddit is capped at 30% of the main feed.
 * Filtering by topic, Gems and search, and the Reddit cap, happen in the page
 * on this list, in the same order as the app.
 */
import { MAX_AGE, REDDIT_CAP, SEVEN_DAYS, WEIGHT_BOOST } from '../../data/firehose';
import { submissionScore, trendingScore } from './score';
import type { Curation, Snapshot, SnapshotItem, Submission, Submissions } from './store';

/** The feed sent to readers stops at this many stories, to keep it light. */
export const MAX_FEED = 100;

export interface FeedItem {
  id: string;
  title: string;
  link: string;
  description: string;
  source: string;
  sourceType: string;
  pubDate: number;
  topics: string[];
  score: number;
  weight: number;
  isGem: boolean;
  /** Set on reader submissions: 'submitted' or 'partner'. */
  submissionType?: 'submitted' | 'partner';
  summary?: { text: string; by: 'ai' | 'cat' };
}

export interface PublicFeed {
  fetchedAt: number | null;
  /** Main feed, best first. The page applies the Reddit cap in the All view, as the app did. */
  items: FeedItem[];
  /** Every Gem, newest gemmed first, even ones that have left the live feed. */
  gems: FeedItem[];
  /** Every approved submission, newest first. */
  submitted: FeedItem[];
  /** Top five for the ticker. */
  ticker: FeedItem[];
  stats: { inFeed: number; gems: number; hidden: number; sources: number; sourcesOk: number };
}

export function submissionItem(sub: Submission, now = Date.now()): FeedItem {
  const type = sub.type === 'partner' ? 'partner' : 'submitted';
  return {
    id: `sub-${sub.id}`,
    title: sub.title || sub.url,
    link: sub.url,
    description: sub.note || '',
    pubDate: sub.submittedAt,
    source: type === 'partner' ? 'Partner' : 'Submitted',
    sourceType: type,
    topics: [],
    score: submissionScore(sub.submittedAt, type, now),
    weight: 0,
    isGem: false,
    submissionType: type,
  };
}

function snapItem(it: SnapshotItem, cur: Curation, now: number): FeedItem {
  const weight = cur.weights[it.id] ?? 0;
  return {
    id: it.id,
    title: it.title,
    link: it.link,
    description: it.description,
    source: it.source,
    sourceType: it.sourceType,
    pubDate: it.pubDate,
    topics: it.topics,
    score: trendingScore(it.pubDate, it.tier, it.velocity, now) + weight * WEIGHT_BOOST,
    weight,
    isGem: Boolean(cur.gems[it.id]),
  };
}

/** Attach a note when it is live (or, for the curator, a draft too). */
function withSummary(item: FeedItem, cur: Curation, includeDrafts: boolean): FeedItem {
  const s = cur.summaries[item.id];
  if (s && (s.status === 'live' || includeDrafts)) item.summary = { text: s.text, by: s.by };
  return item;
}

/** Apply the Reddit cap from the app: at most 30% of the list, Gems exempt. */
export function capReddit(list: FeedItem[]): FeedItem[] {
  const max = Math.ceil(list.length * REDDIT_CAP);
  let n = 0;
  return list.filter((item) => {
    if (item.sourceType !== 'reddit' || item.isGem) return true;
    if (n < max) {
      n++;
      return true;
    }
    return false;
  });
}

export function buildFeed(
  snap: Snapshot | null,
  cur: Curation,
  subs: Submissions,
  opts: { includeDrafts?: boolean; now?: number } = {},
): PublicFeed {
  const now = opts.now ?? Date.now();
  const drafts = opts.includeDrafts ?? false;
  const hidden = (id: string) => Boolean(cur.hidden[id]);

  const rss = (snap?.items ?? [])
    .filter((i) => !hidden(i.id) && now - i.pubDate < MAX_AGE)
    .map((i) => snapItem(i, cur, now));
  const approved = subs.items
    .filter((s) => s.status === 'approved')
    .sort((a, b) => b.submittedAt - a.submittedAt)
    .map((s) => submissionItem(s, now));
  const recentApproved = approved.filter((i) => now - i.pubDate < SEVEN_DAYS && !hidden(i.id));

  const all = [...rss, ...recentApproved].sort((a, b) => b.score - a.score);
  const items = all.map((i) => withSummary({ ...i }, cur, drafts));

  const inFeed = new Set(all.map((i) => i.id));
  const gems = Object.entries(cur.gems)
    .filter(([id]) => !hidden(id))
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id, g]) => {
      const live = all.find((i) => i.id === id);
      const item = live ?? snapItem(g.item, cur, now);
      return withSummary({ ...item, isGem: true }, cur, drafts);
    });

  return {
    fetchedAt: snap?.fetchedAt ?? null,
    items: items.slice(0, MAX_FEED),
    gems,
    submitted: approved.map((i) => withSummary({ ...i }, cur, drafts)),
    ticker: all.slice(0, 5).map((i) => ({ ...i })),
    stats: {
      inFeed: inFeed.size,
      gems: gems.length,
      hidden: Object.keys(cur.hidden).length,
      sources: snap?.sources.length ?? 0,
      sourcesOk: snap?.sources.filter((s) => s.ok).length ?? 0,
    },
  };
}
