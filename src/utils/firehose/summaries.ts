/**
 * "Why this matters" notes, written by Claude at refresh time (never while a
 * visitor waits). Each note is written once per story and kept, so a story
 * costs one call however many people read it.
 *
 * Settings (Netlify environment variables):
 *   ANTHROPIC_API_KEY          required; with no key, no notes are written
 *   FIREHOSE_SUMMARY_MODEL     optional; defaults to claude-opus-5-5
 *   FIREHOSE_SUMMARY_REVIEW    "true" (default) holds each note as a draft for
 *                              the curator to approve; "false" publishes straight away
 *   FIREHOSE_SUMMARY_DAILY_CAP optional; most notes written per Sydney day (default 40)
 *
 * The call goes straight to the Messages API with fetch rather than through
 * the official SDK (@anthropic-ai/sdk), because adding a dependency to the site
 * needs the owner's sign-off. Swapping the SDK in later is a small change to
 * once() below.
 */
import { checkVoice, storyPrompt, VOICE_PROMPT } from './voice';

export const DEFAULT_MODEL = 'claude-opus-5-5';

const env = (k: string): string | undefined =>
  (typeof process !== 'undefined' ? process.env[k] : undefined) ?? (import.meta.env?.[k] as string | undefined);

export const summaryConfig = () => ({
  key: env('ANTHROPIC_API_KEY') || env('FIREHOSE_ANTHROPIC_API_KEY') || '',
  model: env('FIREHOSE_SUMMARY_MODEL') || DEFAULT_MODEL,
  review: (env('FIREHOSE_SUMMARY_REVIEW') ?? 'true').toLowerCase() !== 'false',
  dailyCap: Math.max(0, Number(env('FIREHOSE_SUMMARY_DAILY_CAP') ?? 40) || 0),
});

export interface StoryForSummary {
  title: string;
  description: string;
  source: string;
  sourceType: string;
  note?: string;
}

export type SummaryResult =
  | { ok: true; text: string; model: string; calls: number }
  | { ok: false; reason: string; calls: number };

const API = 'https://api.anthropic.com/v1/messages';

interface ApiResponse {
  stop_reason?: string;
  content?: { type: string; text?: string }[];
  error?: { type?: string; message?: string };
}

async function once(key: string, model: string, prompt: string, signal?: AbortSignal): Promise<string | null> {
  const body = JSON.stringify({
    model,
    max_tokens: 2000,
    // If a safety check declines the request, the API retries on a suitable model itself.
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: VOICE_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  });
  const headers = {
    'content-type': 'application/json',
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    'anthropic-beta': 'server-side-fallback-2026-07-01',
  };
  let res = await fetch(API, { method: 'POST', headers, body, signal });
  // One retry for a busy or overloaded API.
  if (res.status === 429 || res.status === 529 || res.status >= 500) {
    await new Promise((r) => setTimeout(r, 1500));
    res = await fetch(API, { method: 'POST', headers, body, signal });
  }
  const data = (await res.json().catch(() => ({}))) as ApiResponse;
  if (!res.ok) throw new Error(`API ${res.status}${data.error?.type ? ` ${data.error.type}` : ''}`);
  if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') return null;
  const text = (data.content ?? [])
    .map((b) => (b.type === 'text' ? (b.text ?? '') : ''))
    .join('')
    .trim();
  return text || null;
}

/** Write one note. Makes at most two calls: a draft and, if it breaks a voice rule, one rewrite. */
export async function writeSummary(story: StoryForSummary, signal?: AbortSignal): Promise<SummaryResult> {
  const { key, model } = summaryConfig();
  if (!key) return { ok: false, reason: 'no API key', calls: 0 };
  const base = storyPrompt(story);
  let calls = 0;
  try {
    calls++;
    const first = await once(key, model, base, signal);
    if (!first) return { ok: false, reason: 'no text', calls };
    const check = checkVoice(first);
    if (check.ok) return { ok: true, text: check.text, model, calls };

    calls++;
    const retry = await once(
      key,
      model,
      `${base}\n\nAn earlier draft was turned away because it ${check.problems.join(', ')}. Here it is:\n"${check.text}"\n\nWrite a fresh note that keeps to every rule.`,
      signal,
    );
    if (!retry) return { ok: false, reason: 'no text on rewrite', calls };
    const again = checkVoice(retry);
    return again.ok
      ? { ok: true, text: again.text, model, calls }
      : { ok: false, reason: `voice: ${again.problems.join(', ')}`, calls };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message.slice(0, 120) : 'error', calls };
  }
}
