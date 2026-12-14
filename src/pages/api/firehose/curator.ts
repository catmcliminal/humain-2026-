/**
 * Firehose curator API. Everything here needs the curator cookie except
 * sign-in itself.
 *
 *   GET   the feed with drafts, plus the review queue, hidden list and source health
 *   POST  { action, ... } where action is one of:
 *         login { password } | logout
 *         gem { id } | hide { id } | unhide { id } | weight { id, dir: 1 | -1 }
 *         approve { id, type: 'submitted' | 'partner' } | reject { id }
 *         note-approve { id } | note-edit { id, text } | note-clear { id } | note-write { id }
 *         refresh | write-notes
 */
import type { APIRoute } from 'astro';
import { isCurator, curatorPassword, same, signIn, signOut } from '../../../utils/firehose/auth';
import { buildFeed, submissionItem, type FeedItem } from '../../../utils/firehose/feed';
import { runRefresh, writeDueSummaries } from '../../../utils/firehose/refresh';
import { mutate, read, sydneyDate, type SnapshotItem } from '../../../utils/firehose/store';
import { summaryConfig, writeSummary } from '../../../utils/firehose/summaries';
import { checkVoice } from '../../../utils/firehose/voice';

export const prerender = false;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const LOGIN_FAILS_PER_HOUR = 10;

async function curatorView() {
  const [snap, cur, subs] = await Promise.all([read('snapshot'), read('curation'), read('submissions')]);
  const cfg = summaryConfig();
  return {
    curator: true,
    feed: buildFeed(snap, cur, subs, { includeDrafts: true }),
    queue: subs.items
      .filter((s) => s.status === 'pending')
      .sort((a, b) => b.submittedAt - a.submittedAt)
      .map((s) => ({ id: s.id, url: s.url, title: s.title, note: s.note, submittedAt: s.submittedAt })),
    hidden: Object.entries(cur.hidden)
      .sort((a, b) => b[1].at - a[1].at)
      .map(([id, h]) => ({ id, ...h })),
    drafts: Object.entries(cur.summaries)
      .filter(([, s]) => s.status === 'draft')
      .map(([id]) => id),
    sources: snap?.sources ?? [],
    notes: {
      enabled: Boolean(cfg.key),
      model: cfg.model,
      review: cfg.review,
      dailyCap: cfg.dailyCap,
      usedToday: cur.usage[sydneyDate()] ?? 0,
    },
  };
}

/** Find a story by id in the snapshot, the Gems or the approved submissions. */
async function findStory(id: string): Promise<{ item: SnapshotItem | null; feedItem: FeedItem | null; note?: string }> {
  const [snap, cur, subs] = await Promise.all([read('snapshot'), read('curation'), read('submissions')]);
  const item = snap?.items.find((i) => i.id === id) ?? cur.gems[id]?.item ?? null;
  if (item) return { item, feedItem: null };
  const sub = subs.items.find((s) => `sub-${s.id}` === id);
  return sub ? { item: null, feedItem: submissionItem(sub), note: sub.note } : { item: null, feedItem: null };
}

const str = (v: unknown, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const GET: APIRoute = async ({ cookies }) => {
  if (!curatorPassword()) return json({ curator: false, available: false });
  if (!(await isCurator(cookies))) return json({ curator: false, available: true });
  return json(await curatorView());
};

/** Write one story's note now, within the request's time, if notes are on and it has none. */
async function noteNow(id: string): Promise<void> {
  if (!summaryConfig().key) return;
  try {
    await writeDueSummaries(Date.now() + 8000, { onlyIds: [id], reserveMs: 0 });
  } catch {
    /* the next refresh picks it up */
  }
}

export const POST: APIRoute = async ({ request, cookies, url }) => {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return json({ error: 'Bad origin' }, 403);
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  const action = str(body.action, 30);
  const secure = url.protocol === 'https:';

  if (action === 'login') {
    const password = curatorPassword();
    if (!password) return json({ error: 'Curator sign-in isn’t set up yet.' }, 400);
    const hour = Date.now() - 3600000;
    const { result: blocked } = await mutate('submissions', (doc) => {
      doc.loginFails = doc.loginFails.filter((t) => t > hour);
      return doc.loginFails.length >= LOGIN_FAILS_PER_HOUR;
    });
    if (blocked) return json({ error: 'Too many tries. Please wait an hour.' }, 429);
    if (!same(str(body.password, 200), password)) {
      await mutate('submissions', (doc) => {
        doc.loginFails.push(Date.now());
        return true;
      });
      await new Promise((r) => setTimeout(r, 800));
      return json({ error: 'That password didn’t match.' }, 401);
    }
    await signIn(cookies, secure);
    return json(await curatorView());
  }

  if (!(await isCurator(cookies))) return json({ error: 'Please sign in again.' }, 401);

  if (action === 'logout') {
    signOut(cookies);
    return json({ curator: false, available: true });
  }

  const id = str(body.id, 60);

  switch (action) {
    case 'gem': {
      const { item, feedItem } = await findStory(id);
      if (!item && !feedItem) return json({ error: 'That story isn’t in the feed any more.' }, 404);
      const { result: added } = await mutate('curation', (cur) => {
        if (cur.gems[id]) {
          delete cur.gems[id];
          return { replace: cur, result: false };
        }
        if (item) cur.gems[id] = { at: Date.now(), item };
        else if (feedItem)
          cur.gems[id] = {
            at: Date.now(),
            item: {
              ...feedItem,
              sourceId: 'submission',
              sourceType: feedItem.submissionType ?? 'submitted',
              alwaysAI: true,
              categories: [],
              tier: feedItem.submissionType === 'partner' ? 40 : 30,
              velocity: 0,
            },
          };
        return true;
      });
      // A new Gem gets its note straight away when there's time; otherwise the next refresh writes it.
      if (added) await noteNow(id);
      break;
    }
    case 'hide': {
      const { item, feedItem } = await findStory(id);
      const it = item ?? feedItem;
      await mutate('curation', (cur) => {
        cur.hidden[id] = { at: Date.now(), title: it?.title ?? id, source: it?.source ?? '' };
        delete cur.gems[id];
        return true;
      });
      break;
    }
    case 'unhide':
      await mutate('curation', (cur) => {
        delete cur.hidden[id];
        return true;
      });
      break;
    case 'weight': {
      const dir = body.dir === 1 || body.dir === -1 ? body.dir : 0;
      if (!dir) return json({ error: 'Bad weight' }, 400);
      await mutate('curation', (cur) => {
        // Pressing the same arrow again clears it, as in the app.
        if (cur.weights[id] === dir) delete cur.weights[id];
        else cur.weights[id] = dir;
        return true;
      });
      break;
    }
    case 'approve':
    case 'reject': {
      const type = body.type === 'partner' ? 'partner' : 'submitted';
      const { result: found } = await mutate('submissions', (doc) => {
        const s = doc.items.find((x) => x.id === id);
        if (!s) return false;
        s.status = action === 'approve' ? 'approved' : 'rejected';
        s.type = type;
        s.reviewedAt = Date.now();
        // A partner's headline can be corrected on the way in.
        const title = str(body.title, 200);
        if (action === 'approve' && title) s.title = title;
        return true;
      });
      if (!found) return json({ error: 'That submission has gone.' }, 404);
      if (action === 'approve') await noteNow(`sub-${id}`);
      break;
    }
    case 'note-approve':
      await mutate('curation', (cur) => {
        const s = cur.summaries[id];
        if (s) s.status = 'live';
        return true;
      });
      break;
    case 'note-edit': {
      const text = str(body.text, 800).replace(/\s+/g, ' ');
      if (!text) return json({ error: 'The note is empty.' }, 400);
      await mutate('curation', (cur) => {
        cur.summaries[id] = { text, at: Date.now(), status: 'live', by: 'cat' };
        delete cur.skipped[id];
        return true;
      });
      // Tell the curator if her own edit trips a voice rule, without blocking it.
      return json({ ...(await curatorView()), voice: checkVoice(text).problems });
    }
    case 'note-clear':
      await mutate('curation', (cur) => {
        delete cur.summaries[id];
        cur.skipped[id] = Date.now();
        return true;
      });
      break;
    case 'note-write': {
      const cfg = summaryConfig();
      if (!cfg.key) return json({ error: 'Add an ANTHROPIC_API_KEY in Netlify to write notes.' }, 400);
      const { item, feedItem, note } = await findStory(id);
      const it = item ?? feedItem;
      if (!it) return json({ error: 'That story isn’t in the feed any more.' }, 404);
      const res = await writeSummary(
        { title: it.title, description: it.description, source: it.source, sourceType: it.sourceType, note },
        AbortSignal.timeout(9000),
      );
      await mutate('curation', (cur) => {
        const today = sydneyDate();
        cur.usage[today] = (cur.usage[today] ?? 0) + res.calls;
        if (res.ok) {
          cur.summaries[id] = { text: res.text, at: Date.now(), status: 'draft', by: 'ai', model: res.model };
          delete cur.skipped[id];
        }
        return true;
      });
      if (!res.ok) return json({ ...(await curatorView()), error: `No note this time (${res.reason}).` });
      break;
    }
    case 'refresh': {
      const report = await runRefresh({ budgetMs: 9000, summaries: false });
      return json({ ...(await curatorView()), report });
    }
    case 'write-notes': {
      const summaries = await writeDueSummaries(Date.now() + 9000, { reserveMs: 0 });
      return json({ ...(await curatorView()), report: { summaries } });
    }
    default:
      return json({ error: 'Unknown action' }, 400);
  }
  return json(await curatorView());
};
