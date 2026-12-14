/**
 * Firehose reader votes.
 *   GET   { votes: { [storyId]: [up, down] } }
 *   POST  { id, dir: 1 | -1 | 0 }  set, change or (0) take back this browser's vote
 *
 * Votes are shown as counts and never change a story's score or place: a
 * vote is one per browser cookie, which is easy to get around.
 */
import type { APIRoute } from 'astro';
import { mutate, read } from '../../../utils/firehose/store';
import { castVote, isStory, tally } from '../../../utils/firehose/votes';

export const prerender = false;

const json = (data: unknown, status = 200, headers: Record<string, string> = { 'cache-control': 'no-store' }) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } });

export const GET: APIRoute = async () => {
  const doc = await read('votes');
  const votes = Object.fromEntries(Object.entries(doc.items).map(([id, entry]) => [id, tally(entry)]));
  // Cached briefly on the CDN so a busy page doesn't run server code per visit.
  return json({ votes }, 200, {
    'cache-control': 'public, max-age=0, must-revalidate',
    'netlify-cdn-cache-control': 'public, s-maxage=30, stale-while-revalidate=60',
  });
};

const VID = 'hm_vid';

export const POST: APIRoute = async ({ request, cookies, url }) => {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return json({ error: 'Bad origin' }, 403);
  const body = (await request.json().catch(() => null)) as { id?: unknown; dir?: unknown } | null;
  const id = body?.id;
  const dir = body?.dir;
  if (typeof id !== 'string' || (dir !== 1 && dir !== -1 && dir !== 0)) return json({ error: 'Bad request' }, 400);

  const [snap, cur, subs] = await Promise.all([read('snapshot'), read('curation'), read('submissions')]);
  if (!isStory(id, snap, cur, subs)) return json({ error: 'That story is no longer in the feed.' }, 404);

  let vid = cookies.get(VID)?.value;
  if (!vid || !/^[0-9a-f-]{36}$/.test(vid)) {
    vid = crypto.randomUUID();
    cookies.set(VID, vid, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 * 24 * 365 });
  }

  try {
    const { result } = await mutate('votes', (doc) => castVote(doc, vid, id, dir));
    if (!result) return json({ error: 'Lots of votes are coming in right now. Please try again later.' }, 429);
    return json({ count: result });
  } catch {
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
};
