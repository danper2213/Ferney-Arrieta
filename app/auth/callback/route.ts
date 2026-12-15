import { NextResponse, type NextRequest } from 'next/server';
import { buildAuthConfirmLocation } from '@/lib/auth/site-url';

/**
 * Email links land here. Do not verify the token on GET: mail apps prefetch
 * the URL and would consume it. The confirm page verifies after a click.
 * The URL fragment (#access_token) is kept by the browser across this redirect.
 */
export async function GET(request: NextRequest) {
  return NextResponse.redirect(buildAuthConfirmLocation(request.url));
}
