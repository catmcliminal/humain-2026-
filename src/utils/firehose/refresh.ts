/**
 * The Firehose refresh: fetch every source, filter and score, save the
 * snapshot, then write "Why this matters" notes for the stories that need one.
 *
 * Runs once a day (by default) from the scheduled function
 * (netlify/functions/firehose-refresh.mts), and on demand when the curator
 * presses Refresh or the snapshot is missing or overdue. A lock stops two
 * refreshes running at once. Every step works to a deadline so the whole run
 * fits inside Netlify's function time limit; notes it doesn't reach are
 * written on the next run.
 */
import { SOURCES } from '../../data/firehose';
import { buildFeed } from './feed';
import { fetchSource, type RawItem, type SourceStatus } from './rss';
import { getTopics, isAIRelated, tierScore, velocityScore } from './score';
import { mutate, read, releaseLock, sydneyDate, takeLock, write, type Snapshot, type SnapshotItem } from './store';
import { summaryConfig, writeSummary } from './summaries';

/**
 * A refresh is overdue after this long. The schedule (netlify/functions/
 * firehose-refresh.mts) runs once a day, so this allows a day plus an hour's
 * slack. It only matters when a scheduled run was missed, and on deploy
 * previews, where schedules don't run.
 */
export const STALE_MS = 25 * 60 * 60 * 1000;
/**
 * How many top stories get a note automatically, besides Gems and approved
 * submissions. Off by default to keep AI costs down: notes are written for
 * the stories Cat picks. Set FIREHOSE_SUMMARY_TOP_STORIES in Netlify to turn
 * it on (for example 6).
 */
function topN(): number {
  const raw = (typeof process !== 'undefined' ? process.env?.FIREHOSE_SUMMARY_TOP_STORIES : undefined) ??
    (import.meta as { env?: Record<string, string | undefined> }).env?.FIREHOSE_SUMMARY_TOP_STORIES;
  const n = Number(raw ?? 0);
  return Number.isFinite(n) ? Math.max(0, Math.min(20, Math.floor(n))) : 0;
}
/** Notes written in parallel. */
const PARALLEL = 4;

export interface RefreshReport {
  ran: boolean;
  reason?: string;
  items?: number;
  sources?: { ok: number; failed: string[] };
  summaries?: { written: number; failed: number; skipped: string };
  ms: number;
}

async function refreshFeeds(deadline: number): Promise<{ snap: Snapshot; failed: string[] }> {
  const previous = await read('snapshot');
  const signal = AbortSignal.timeout(Math.max(3000, deadline - Date.now()));
  const results = await Promise.all(SOURCES.map((s) => fetchSource(s, signal)));

  const statuses: SourceStatus[] = results.map((r) => r.status);
  const failed = statuses.filter((s) => !s.ok).map((s) => s.name);

  // A source that fails this time keeps the stories it had last time, so one
  // bad fetch doesn't empty its corner of the feed.
  let raw: RawItem[] = results.flatMap((r) => r.items);
  if (previous) {
    const failedIds = new Set(statuses.filter((s) => !s.ok).map((s) => s.id));
    raw = raw.concat(previous.items.filter((i) => failedIds.has(i.sourceId)));
  }

  // Same story from two places (or twice in one feed) appears once.
  const seen = new Set<string>();
  raw = raw.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));

  const ai = raw.filter(isAIRelated);
  const items: SnapshotItem[] = ai
    .map((i) => ({ ...i, topics: getTopics(i), tier: tierScore(i.source), velocity: velocityScore(i, ai) }))
    .sort((a, b) => b.tier + b.velocity - (a.tier + a.velocity) || b.pubDate - a.pubDate);

  const snap: Snapshot = { fetchedAt: Date.now(), items, sources: statuses };
  await write('snapshot', snap);
  return { snap, failed };
}

/** Which stories need a note now, most important first. */
async function summaryQueue(): Promise<{ id: string; story: Parameters<typeof writeSummary>[0] }[]> {
  const [snap, cur, subs] = await Promise.all([read('snapshot'), read('curation'), read('submissions')]);
  const feed = buildFeed(snap, cur, subs);
  const notes = cur.summaries;
  const wants = (id: string) => !notes[id] && !cur.skipped[id] && !cur.hidden[id];
  const noteFor = (id: string) => subs.items.find((s) => `sub-${s.id}` === id)?.note;

  const ordered = [
    ...feed.gems,
    ...feed.submitted.filter((i) => Date.now() - i.pubDate < 7 * 86400000),
    ...feed.items.filter((i) => i.weight >= 0).slice(0, topN()),
  ];
  const seen = new Set<string>();
  return ordered
    .filter((i) => wants(i.id) && !seen.has(i.id) && (seen.add(i.id), true))
    .map((i) => ({
      id: i.id,
      story: { title: i.title, description: i.description, source: i.source, sourceType: i.sourceType, note: i.submissionType ? noteFor(i.id) : undefined },
    }));
}

/** Write notes until the queue, the daily cap or the deadline runs out. */
export async function writeDueSummaries(
  deadline: number,
  opts: { onlyIds?: string[]; reserveMs?: number } = {},
): Promise<RefreshReport['summaries']> {
  const cfg = summaryConfig();
  if (!cfg.key) return { written: 0, failed: 0, skipped: 'no ANTHROPIC_API_KEY set' };
  let queue = await summaryQueue();
  if (opts.onlyIds) queue = queue.filter((q) => opts.onlyIds!.includes(q.id));
  const today = sydneyDate();
  const used = (await read('curation')).usage[today] ?? 0;
  const room = Math.max(0, cfg.dailyCap - used);
  if (!queue.length) return { written: 0, failed: 0, skipped: 'nothing new to write' };
  if (!room) return { written: 0, failed: 0, skipped: `daily cap of ${cfg.dailyCap} reached` };
  queue = queue.slice(0, room);

  let written = 0;
  let failed = 0;
  let cursor = 0;
  // Don't start a note unless there's time for it (and a rewrite) before the deadline.
  const lastStart = deadline - (opts.reserveMs ?? 12000);

  async function worker() {
    while (cursor < queue.length && Date.now() < lastStart) {
      const job = queue[cursor++];
      const res = await writeSummary(job.story, AbortSignal.timeout(Math.max(5000, deadline - Date.now())));
      await mutate('curation', (cur) => {
        cur.usage[today] = (cur.usage[today] ?? 0) + res.calls;
        // Keep only the last two weeks of usage counts.
        for (const d of Object.keys(cur.usage)) if (d < sydneyDate(Date.now() - 14 * 86400000)) delete cur.usage[d];
        if (res.ok) {
          cur.summaries[job.id] = { text: res.text, at: Date.now(), status: cfg.review ? 'draft' : 'live', by: 'ai', model: res.model };
        } else if (!/abort|timeout/i.test(res.reason)) {
          cur.skipped[job.id] = Date.now();
        }
        return true;
      });
      if (res.ok) written++;
      else failed++;
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker));
  const left = queue.length - written - failed;
  return { written, failed, skipped: left > 0 ? `${left} left for the next run` : '' };
}

/**
 * Run a refresh. `budgetMs` is how long the caller can wait in total.
 * Returns straight away, without fetching, if another refresh holds the lock.
 */
export async function runRefresh(opts: {
  budgetMs: number;
  feeds?: boolean;
  summaries?: boolean;
  reserveMs?: number;
  onlyIds?: string[];
}): Promise<RefreshReport> {
  const start = Date.now();
  const deadline = start + opts.budgetMs;
  if (!(await takeLock(opts.budgetMs + 5000))) return { ran: false, reason: 'another refresh is running', ms: 0 };
  try {
    const report: RefreshReport = { ran: true, ms: 0 };
    if (opts.feeds !== false) {
      const { snap, failed } = await refreshFeeds(Math.min(deadline - 500, start + 9000));
      report.items = snap.items.length;
      report.sources = { ok: snap.sources.length - failed.length, failed };
    }
    if (opts.summaries !== false)
      report.summaries = await writeDueSummaries(deadline, { reserveMs: opts.reserveMs, onlyIds: opts.onlyIds });
    report.ms = Date.now() - start;
    return report;
  } finally {
    await releaseLock().catch(() => {});
  }
}

/** True when there is no snapshot yet or the last refresh is overdue. */
export async function isStale(): Promise<boolean> {
  const snap = await read('snapshot');
  return !snap || Date.now() - snap.fetchedAt > STALE_MS;
}
