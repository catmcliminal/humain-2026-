/**
 * Firehose storage, in Netlify Blobs (same pattern as /manifesto: a few JSON
 * documents, each changed with an etag-guarded read-modify-write so two
 * writers can't overwrite each other). Outside Netlify (local dev) it falls
 * back to memory.
 *
 * Documents in the "firehose" store:
 *   snapshot     the feed as of the last refresh (written 4 times a day)
 *   curation     Gems, hidden stories, weights and "Why this matters" notes
 *   submissions  reader submissions and the spam counters
 *   votes        reader up and down votes
 *   lock         a short lease so two refreshes never run at once
 *
 * The store is site-wide, so a deploy preview and production share it.
 */
import { getStore } from '@netlify/blobs';
import type { RawItem, SourceStatus } from './rss';

export interface SnapshotItem extends RawItem {
  topics: string[];
  tier: number;
  velocity: number;
}

export interface Snapshot {
  fetchedAt: number;
  items: SnapshotItem[];
  sources: SourceStatus[];
}

export interface Summary {
  text: string;
  at: number;
  /** 'draft' waits for the curator; 'live' shows on the page. */
  status: 'draft' | 'live';
  /** 'ai' was written by the summary model; 'cat' was written or edited by the curator. */
  by: 'ai' | 'cat';
  model?: string;
}

export interface GemRecord {
  at: number;
  item: SnapshotItem;
}

export interface Curation {
  gems: Record<string, GemRecord>;
  hidden: Record<string, { at: number; title: string; source: string }>;
  weights: Record<string, 1 | -1>;
  summaries: Record<string, Summary>;
  /** Items the summary model has tried and failed (or that the curator cleared), so they aren't retried every run. */
  skipped: Record<string, number>;
  /** Summary calls made per Sydney date, for the daily cap. */
  usage: Record<string, number>;
}

export interface Submission {
  id: string;
  url: string;
  title: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  type: 'submitted' | 'partner';
  submittedAt: number;
  reviewedAt?: number;
  vid: string;
}

export interface Submissions {
  items: Submission[];
  /** Recent submission times per visitor and across the site, for rate limits. */
  byVisitor: Record<string, number[]>;
  recent: number[];
  /** Recent failed curator logins, for the login limit. */
  loginFails: number[];
}

export interface Votes {
  /** Per story: each visitor's vote, and when the last one came in. */
  items: Record<string, { at: number; by: Record<string, 1 | -1> }>;
  /** Recent vote times across the site, for the rate limit. */
  recent: number[];
}

type DocName = 'snapshot' | 'curation' | 'submissions' | 'votes' | 'lock';
type Docs = { snapshot: Snapshot | null; curation: Curation; submissions: Submissions; votes: Votes; lock: { until: number } };

const empty: { [K in DocName]: () => Docs[K] } = {
  snapshot: () => null,
  curation: () => ({ gems: {}, hidden: {}, weights: {}, summaries: {}, skipped: {}, usage: {} }),
  submissions: () => ({ items: [], byVisitor: {}, recent: [], loginFails: [] }),
  votes: () => ({ items: {}, recent: [] }),
  lock: () => ({ until: 0 }),
};

const memory: Partial<Docs> = {};

function store() {
  try {
    return getStore({ name: 'firehose', consistency: 'strong' });
  } catch {
    return null;
  }
}

function withDefaults<K extends DocName>(name: K, got: unknown): Docs[K] {
  const base = empty[name]();
  if (got == null) return base;
  if (base == null) return got as Docs[K];
  return { ...(base as object), ...(got as object) } as Docs[K];
}

export async function read<K extends DocName>(name: K): Promise<Docs[K]> {
  const s = store();
  if (!s) return (memory[name] as Docs[K]) ?? empty[name]();
  const got = await s.get(name, { type: 'json' });
  return withDefaults(name, got);
}

/**
 * Change one document. `change` gets the current value and edits it in place
 * (or returns a replacement); its return value comes back as `result`.
 * Retries when another writer got in first.
 */
export async function mutate<K extends DocName, T>(
  name: K,
  change: (doc: Docs[K]) => T | { replace: Docs[K]; result: T },
): Promise<{ doc: Docs[K]; result: T }> {
  const s = store();
  if (!s) {
    let doc = (memory[name] as Docs[K]) ?? empty[name]();
    let result = change(doc) as T;
    if (result && typeof result === 'object' && 'replace' in (result as object)) {
      const r = result as unknown as { replace: Docs[K]; result: T };
      doc = r.replace;
      result = r.result;
    }
    memory[name] = doc;
    return { doc, result };
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const current = await s.getWithMetadata(name, { type: 'json' });
    let doc = withDefaults(name, current?.data);
    let result = change(doc) as T;
    if (result && typeof result === 'object' && 'replace' in (result as object)) {
      const r = result as unknown as { replace: Docs[K]; result: T };
      doc = r.replace;
      result = r.result;
    }
    const written = current
      ? await s.setJSON(name, doc, { onlyIfMatch: current.etag })
      : await s.setJSON(name, doc, { onlyIfNew: true });
    if (written.modified) return { doc, result };
  }
  throw new Error(`Could not save ${name} after several tries`);
}

/** Overwrite a document outright. Used for the snapshot, which only the refresh writes, under the lock. */
export async function write<K extends DocName>(name: K, doc: Docs[K]): Promise<void> {
  const s = store();
  if (!s) {
    memory[name] = doc;
    return;
  }
  await s.setJSON(name, doc);
}

/** Take the refresh lease for `ms`. Returns false if another refresh holds it. */
export async function takeLock(ms: number): Promise<boolean> {
  const now = Date.now();
  const { result } = await mutate('lock', (doc) => {
    if (doc.until > now) return false;
    doc.until = now + ms;
    return true;
  });
  return result;
}

export async function releaseLock(): Promise<void> {
  await mutate('lock', (doc) => {
    doc.until = 0;
    return true;
  });
}

/** Today's date in Sydney, for the daily summary cap. */
export const sydneyDate = (t = Date.now()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date(t));
