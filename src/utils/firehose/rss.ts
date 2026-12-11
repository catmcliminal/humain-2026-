/**
 * Server-side feed fetching and parsing for Firehose.
 *
 * The old app fetched feeds in the visitor's browser through free public
 * relay services (CORS proxies and rss2json). Here the server fetches each
 * feed itself at refresh time, with no third-party relay in between, and
 * strips all markup from feed text before it is saved. A feed that turns
 * away the request keeps its stories from the last good refresh.
 *
 * The parser is deliberately small: it reads RSS <item> and Atom <entry>
 * elements and the handful of fields Firehose uses, with no dependencies.
 */
import { MAX_ITEMS, type Source } from '../../data/firehose';

export interface RawItem {
  id: string;
  title: string;
  link: string;
  pubDate: number;
  description: string;
  source: string;
  sourceId: string;
  /** A feed's type, or 'submitted' / 'partner' for a reader submission kept as a Gem. */
  sourceType: Source['type'] | 'submitted' | 'partner';
  alwaysAI: boolean;
  categories: string[];
}

export interface SourceStatus {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  via?: 'direct';
  error?: string;
}

const UA = 'humAIn Firehose/1.0 (+https://www.humain.au/firehose)';
const TIMEOUT_MS = 8000;

/** Stable URL-based ID so gems, hides and weights survive refreshes. Unchanged from the app. */
export function urlId(url: string): string {
  let h = 0;
  for (let i = 0; i < url.length; i++) h = (Math.imul(31, h) + url.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', middot: '·', bull: '•',
  copy: '©', reg: '®', trade: '™', eacute: 'é', egrave: 'è', aacute: 'á', agrave: 'à', ccedil: 'ç',
  ouml: 'ö', uuml: 'ü', auml: 'ä', ntilde: 'ñ', iacute: 'í', oacute: 'ó', uacute: 'ú', zwj: '', zwnj: '',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    }
    return NAMED[code.toLowerCase()] ?? m;
  });
}

const unCdata = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');

/** Strip tags, decode entities and remove Reddit boilerplate. Unchanged rules from the app. */
export function cleanDescription(raw: string, sourceType: Source['type']): string {
  if (!raw) return '';
  // Feeds often entity-encode their HTML, so decode once before stripping tags.
  let text = decodeEntities(unCdata(raw))
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
  text = decodeEntities(text);
  if (sourceType === 'reddit') {
    text = text.replace(/submitted by\s+\/u\/\S+.*/is, '').trim();
    text = text.replace(/\[link\]|\[comments\]/gi, '').trim();
  }
  return text.replace(/\s+/g, ' ').trim();
}

function blocks(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'gi');
  return [...xml.matchAll(re)].map((m) => m[1]);
}

function field(block: string, ...tags: string[]): string {
  for (const tag of tags) {
    const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i');
    const m = block.match(re);
    if (m && m[1].trim()) return unCdata(m[1]).trim();
  }
  return '';
}

function atomLink(block: string): string {
  const links = [...block.matchAll(/<link\b([^>]*?)\/?>/gi)].map((m) => m[1]);
  const pick =
    links.find((a) => /rel=["']alternate["']/i.test(a)) ?? links.find((a) => !/rel=/i.test(a)) ?? links[0];
  const href = pick?.match(/href=["']([^"']+)["']/i)?.[1];
  return href ? decodeEntities(href) : '';
}

function toTime(s: string): number {
  const t = s ? new Date(s).getTime() : NaN;
  return Number.isFinite(t) ? t : Date.now();
}

/** Parse an RSS or Atom document into Firehose items. */
export function parseFeed(xml: string, source: Source): RawItem[] {
  const isAtom = !/<item[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const entries = isAtom ? blocks(xml, 'entry') : blocks(xml, 'item');
  const max = source.type === 'reddit' ? MAX_ITEMS.reddit : MAX_ITEMS.other;
  return entries
    .slice(0, max)
    .map((b, idx): RawItem => {
      const title = decodeEntities(decodeEntities(field(b, 'title')).replace(/<[^>]*>/g, '')).trim();
      let link = decodeEntities(field(b, 'link'));
      if (!/^https?:\/\//i.test(link)) link = atomLink(b);
      const pub = field(b, 'pubDate', 'published', 'updated', 'dc:date');
      const desc = field(b, 'description', 'summary', 'content:encoded', 'content');
      const categories = [...b.matchAll(/<category\b([^>]*)>([\s\S]*?)<\/category>|<category\b([^>]*?)\/>/gi)]
        .map((m) => (m[2] ? unCdata(m[2]) : (m[3] ?? '').match(/term=["']([^"']+)["']/i)?.[1] ?? ''))
        .map((c) => decodeEntities(c).trim().toLowerCase())
        .filter(Boolean);
      return {
        id: link ? urlId(link) : `${source.id}-${idx}`,
        title,
        link,
        pubDate: toTime(pub),
        description: cleanDescription(desc, source.type).slice(0, 220),
        source: source.name,
        sourceId: source.id,
        sourceType: source.type,
        alwaysAI: source.alwaysAI ?? false,
        categories,
      };
    })
    .filter((i) => i.title && /^https?:\/\//i.test(i.link));
}

async function get(url: string, signal?: AbortSignal): Promise<Response> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  return fetch(url, {
    headers: { 'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    redirect: 'follow',
  });
}

/** Fetch one source directly. Never throws. */
export async function fetchSource(source: Source, signal?: AbortSignal): Promise<{ items: RawItem[]; status: SourceStatus }> {
  const status: SourceStatus = { id: source.id, name: source.name, ok: false, count: 0 };
  try {
    const res = await get(source.url, signal);
    const text = res.ok ? await res.text() : '';
    const items = text.length >= 100 ? parseFeed(text, source) : [];
    if (items.length) return { items, status: { ...status, ok: true, count: items.length, via: 'direct' } };
    status.error = res.ok ? 'no items' : `HTTP ${res.status}`;
  } catch (e) {
    status.error = e instanceof Error ? e.name : 'error';
  }
  return { items: [], status };
}
