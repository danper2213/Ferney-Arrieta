import { headers } from 'next/headers';
import { normalizeAuthOrigin } from '@/lib/auth/password-recovery';

/**
 * Resolves the public site origin for auth redirect URLs (password recovery, etc.).
 */
export async function getSiteOrigin(): Promise<string> {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/$/, '');
  if (configured) return normalizeAuthOrigin(configured);

  const headerStore = await headers();
  const host =
    headerStore.get('x-forwarded-host') ??
    headerStore.get('host') ??
    'localhost:3000';
  const proto =
    headerStore.get('x-forwarded-proto') ??
    (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');

  return normalizeAuthOrigin(`${proto}://${host}`);
}

/** Only allow same-origin relative paths (no protocol-relative or external URLs). */
export function safeAuthNextPath(next: string | null | undefined, fallback = '/'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//')) return fallback;
  return next;
}

const AUTH_LINK_FORWARDED_PARAMS = [
  'code',
  'token_hash',
  'type',
  'next',
  'error',
  'error_code',
  'error_description',
] as const;

/**
 * Forwards the email-link params to a page that verifies them only after a
 * click. A GET on /auth/callback must not exchange the code: inbox scanners
 * prefetch that URL and burn the one-time token.
 */
export function buildAuthConfirmLocation(requestUrl: string): string {
  const url = new URL(requestUrl);
  const confirm = new URL('/auth/confirm', normalizeAuthOrigin(url.origin));

  for (const key of AUTH_LINK_FORWARDED_PARAMS) {
    const value = url.searchParams.get(key);
    if (value) confirm.searchParams.set(key, value);
  }

  const fallback = confirm.searchParams.get('type') === 'recovery' ? '/reset-password' : '/';
  confirm.searchParams.set('next', safeAuthNextPath(confirm.searchParams.get('next'), fallback));

  return confirm.toString();
}
