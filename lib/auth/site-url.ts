import { headers } from 'next/headers';

/**
 * Resolves the public site origin for auth redirect URLs (password recovery, etc.).
 */
export async function getSiteOrigin(): Promise<string> {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/$/, '');
  if (configured) return configured;

  const headerStore = await headers();
  const host =
    headerStore.get('x-forwarded-host') ??
    headerStore.get('host') ??
    'localhost:3000';
  const proto =
    headerStore.get('x-forwarded-proto') ??
    (host.includes('localhost') ? 'http' : 'https');

  return `${proto}://${host}`;
}

/** Only allow same-origin relative paths (no protocol-relative or external URLs). */
export function safeAuthNextPath(next: string | null | undefined, fallback = '/'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//')) return fallback;
  return next;
}
