/**
 * Firehose public API.
 *   GET   the feed as of the last refresh, with curation applied
 *   POST  { action: 'submit', url, title?, note?, website? }  send a story for review
 *         { action: 'refresh' }  refresh now, only if the snapshot is missing or overdue
 */
import type { APIRoute } from 'astro';
import { buildFeed } from '../../utils/firehose/feed';
import { isStale, runRefresh, STALE_MS } from '../../utils/firehose/refresh';
import { mutate, read } from '../../utils/firehose/store';
import { admit, checkFields, normaliseUrl } from '../../utils/firehose/submit';

export const prerender = false;

const json = (data: unknown, status = 200, cache = 'no-store', cdn?: string) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': cache,
      ...(cdn ? { 'netlify-cdn-cache-control': cdn } : {}),
    },
  });

const VID = 'hm_vid';
function visitor(cookies: Parameters<APIRoute>[0]['cookies'], secure: boolean) {
  let vid = cookies.get(VID)?.value;
  if (!vid || !/^[0-9a-f-]{36}$/.test(vid)) {
    vid = crypto.randomUUID();
    cookies.set(VID, vid, { path: '/', httpOnly: true, sameSite: 'lax', secure, maxAge: 60 * 60 * 24 * 365 });
  }
  return vid;
}

export const GET: APIRoute = async () => {
  const [snap, cur, subs] = await Promise.all([read('snapshot'), read('curation'), read('submissions')]);
  const feed = buildFeed(snap, cur, subs);
  const stale = !snap || Date.now() - snap.fetchedAt > STALE_MS;
  // Netlify's CDN keeps one copy of the feed for every visitor for an hour, so
  // a visit almost never runs server code. The feed only changes once a day
  // and when Cat curates, and her changes reach readers within the hour.
  if (stale) return json({ ...feed, stale }, 200, 'no-store');
  return json({ ...feed, stale }, 200, 'public, max-age=300', 'public, durable, s-maxage=3600, stale-while-revalidate=600');
};

export const POST: APIRoute = async ({ request, cookies, url }) => {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return json({ error: 'Bad origin' }, 403);
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }

  if (body.action === 'refresh') {
    if (!(await isStale())) return json({ ran: false, reason: 'fresh' });
    const report = await runRefresh({ budgetMs: 9000, summaries: false });
    return json(report);
  }

  if (body.action !== 'submit') return json({ error: 'Unknown action' }, 400);

  const fields = checkFields(body);
  if (!fields.ok) return fields.status === 200 ? json({ ok: true }) : json({ error: fields.error }, fields.status);

  const vid = visitor(cookies, url.protocol === 'https:');
  const snap = await read('snapshot');
  const live = new Set((snap?.items ?? []).map((i) => normaliseUrl(i.link)).filter((u): u is string => Boolean(u)));

  try {
    const { result } = await mutate('submissions', (doc) => {
      const now = Date.now();
      const problem = admit(doc, vid, fields.url, live, now);
      if (problem) return problem;
      doc.items.push({
        id: crypto.randomUUID().slice(0, 12),
        url: fields.url,
        title: fields.title,
        note: fields.note,
        status: 'pending',
        type: 'submitted',
        submittedAt: now,
        vid,
      });
      // Keep rejected submissions for 30 days so repeat sends are caught, then let them go.
      doc.items = doc.items.filter((s) => s.status !== 'rejected' || now - (s.reviewedAt ?? now) < 30 * 86400000);
      doc.recent.push(now);
      (doc.byVisitor[vid] ??= []).push(now);
      return null;
    });
    if (result) return json({ error: result }, 429);
    return json({ ok: true, queued: true });
  } catch {
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
};
