/**
 * Curator sign-in for Firehose. The old app turned curator mode on with
 * ?curator=true in the address, which anyone could type. Here the curator
 * signs in with a password kept in the FIREHOSE_CURATOR_PASSWORD environment
 * variable, and gets a signed, http-only cookie for 30 days. With no password
 * set, curator mode is off.
 */
import type { AstroCookies } from 'astro';

export const COOKIE = 'fh_curator';
export const HINT = 'fh_c';
const DAYS = 30;

const env = (k: string): string | undefined =>
  (typeof process !== 'undefined' ? process.env[k] : undefined) ?? (import.meta.env?.[k] as string | undefined);

export const curatorPassword = () => env('FIREHOSE_CURATOR_PASSWORD') || '';

const enc = new TextEncoder();

async function hmac(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(`firehose:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Buffer.from(sig).toString('base64url');
}

/** Constant-time string comparison. */
export function same(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function signIn(cookies: AstroCookies, secure: boolean): Promise<void> {
  const exp = Date.now() + DAYS * 86400000;
  const value = `${exp}.${await hmac(String(exp), curatorPassword())}`;
  cookies.set(COOKIE, value, { path: '/', httpOnly: true, sameSite: 'strict', secure, maxAge: DAYS * 86400 });
  // A harmless hint the page can read, so ordinary visitors never call the curator API.
  cookies.set(HINT, '1', { path: '/', sameSite: 'strict', secure, maxAge: DAYS * 86400 });
}

export function signOut(cookies: AstroCookies): void {
  cookies.delete(COOKIE, { path: '/' });
  cookies.delete(HINT, { path: '/' });
}

export async function isCurator(cookies: AstroCookies): Promise<boolean> {
  const secret = curatorPassword();
  const value = cookies.get(COOKIE)?.value;
  if (!secret || !value) return false;
  const [exp, sig] = value.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return same(sig, await hmac(exp, secret));
}
