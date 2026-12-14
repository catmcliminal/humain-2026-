/** Reader votes: one up or down per browser per story. */
import type { Curation, Snapshot, Submissions, Votes } from './store';

/** Across the whole site, so a script can't run the store up without limit. */
export const SITE_PER_HOUR = 600;
/** A story's votes are dropped this long after its last one, unless it is a Gem or a submission. */
const KEEP_MS = 90 * 86400000;

export const tally = (entry: Votes['items'][string] | undefined): [number, number] => {
  const all = Object.values(entry?.by ?? {});
  return [all.filter((v) => v === 1).length, all.filter((v) => v === -1).length];
};

/** Only stories the page can actually show take votes. */
export function isStory(id: string, snap: Snapshot | null, cur: Curation, subs: Submissions): boolean {
  if (cur.hidden[id]) return false;
  return (
    Boolean(snap?.items.some((i) => i.id === id)) ||
    Object.hasOwn(cur.gems, id) ||
    subs.items.some((s) => s.status === 'approved' && `sub-${s.id}` === id)
  );
}

/** Record a vote inside the votes write. Returns the new [up, down], or null when rate limited. */
export function castVote(doc: Votes, vid: string, id: string, dir: 1 | -1 | 0, now = Date.now()): [number, number] | null {
  doc.recent = doc.recent.filter((t) => t > now - 3600000);
  if (doc.recent.length >= SITE_PER_HOUR) return null;
  doc.recent.push(now);
  for (const [key, entry] of Object.entries(doc.items)) {
    if (now - entry.at > KEEP_MS && !key.startsWith('sub-')) delete doc.items[key];
  }
  const entry = (doc.items[id] ??= { at: now, by: {} });
  entry.at = now;
  if (dir === 0) delete entry.by[vid];
  else entry.by[vid] = dir;
  return tally(entry);
}
