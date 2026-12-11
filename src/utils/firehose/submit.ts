/**
 * Reader submissions: checks and limits. A submission is only ever a link,
 * an optional headline and an optional short note. Nothing appears on the
 * page until the curator approves it in the review queue.
 */
import { anyFlagged } from '../flagwords';
import type { Submissions } from './store';

export const LIMITS = { url: 500, title: 200, note: 280 };
/** Per visitor: this many an hour and this many a day. */
export const PER_VISITOR = { hour: 3, day: 10 };
/** Across the whole site: this many an hour, then the form pauses. */
export const SITE_PER_HOUR = 30;
/** The queue stops taking new links once this many are waiting. */
export const MAX_PENDING = 200;

const SHORTENERS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at',
  'tiny.cc', 'lnkd.in', 'rb.gy', 'bl.ink', 'short.io', 'shorte.st', 'adf.ly', 't.ly', 'v.gd', 'qr.ae', 'linktr.ee',
];

export const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Normalise a URL for duplicate checks: no hash, no tracking parameters, no trailing slash. */
export function normaliseUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!host.includes('.') || host === 'localhost' || /^[\d.]+$/.test(host) || host.includes(':')) return null;
  u.hash = '';
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|mc_|ref$|ref_src)/i.test(k)) u.searchParams.delete(k);
  u.hostname = host.replace(/^www\./, '');
  if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, '');
  return u.toString().replace(/\/$/, '');
}

export function isShortener(url: string): boolean {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  return SHORTENERS.some((s) => host === s || host.endsWith('.' + s));
}

export type Check = { ok: true; url: string; title: string; note: string } | { ok: false; error: string; status: number };

/** Check the fields of a submission. Doesn't touch storage. */
export function checkFields(body: Record<string, unknown>): Check {
  // Honeypot: a field people never see. Bots fill it in.
  if (clean(body.website, 200)) return { ok: false, error: 'Thanks, we got it.', status: 200 };
  const rawUrl = clean(body.url, LIMITS.url);
  const url = rawUrl ? normaliseUrl(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`) : null;
  if (!url) return { ok: false, error: 'That link doesn’t look right. Paste the full address of the story.', status: 400 };
  if (isShortener(url)) return { ok: false, error: 'Please send the full link rather than a shortened one.', status: 400 };
  const title = clean(body.title, LIMITS.title);
  const note = clean(body.note, LIMITS.note);
  if (anyFlagged(url, title, note)) return { ok: false, error: 'We can’t take that one. Please reword it.', status: 400 };
  return { ok: true, url, title, note };
}

/** Apply the rate limits and duplicate check, inside the submissions write. Returns an error message or null. */
export function admit(doc: Submissions, vid: string, url: string, liveLinks: Set<string>, now = Date.now()): string | null {
  const hour = now - 3600000;
  const day = now - 86400000;
  doc.recent = doc.recent.filter((t) => t > hour);
  for (const [v, times] of Object.entries(doc.byVisitor)) {
    const keep = times.filter((t) => t > day);
    if (keep.length) doc.byVisitor[v] = keep;
    else delete doc.byVisitor[v];
  }
  const mine = doc.byVisitor[vid] ?? [];
  if (mine.filter((t) => t > hour).length >= PER_VISITOR.hour || mine.length >= PER_VISITOR.day)
    return 'You’ve sent a few already. Thanks! Try again a bit later.';
  if (doc.recent.length >= SITE_PER_HOUR) return 'Lots of links are coming in right now. Please try again in an hour.';
  if (doc.items.filter((s) => s.status === 'pending').length >= MAX_PENDING)
    return 'The review queue is full right now. Please try again tomorrow.';
  if (liveLinks.has(url) || doc.items.some((s) => s.status !== 'rejected' && normaliseUrl(s.url) === url))
    return 'That story is already in Firehose or waiting for review.';
  return null;
}
