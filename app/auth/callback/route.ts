import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createSupabaseForAction } from '@/lib/supabase/action-client';
import { getSupabasePublicEnv } from '@/lib/supabase/env';
import { safeAuthNextPath } from '@/lib/auth/site-url';

/**
 * Completes Supabase PKCE / OTP auth (email confirmation / password recovery)
 * and redirects to the requested in-app path.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = safeAuthNextPath(
    searchParams.get('next'),
    type === 'recovery' ? '/reset-password' : '/',
  );
  const loginError = `${origin}/login?error=${encodeURIComponent(
    'No se pudo validar el enlace. Solicita uno nuevo desde recuperar contraseña.',
  )}`;

  const env = getSupabasePublicEnv();
  if (!env) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        'Error de configuración del servidor. Contacta al administrador.',
      )}`,
    );
  }

  const cookieStore = await cookies();
  const supabase = createSupabaseForAction(env.url, env.key, cookieStore);

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error('Error en auth/callback (code)', error);
      return NextResponse.redirect(loginError);
    }
    return NextResponse.redirect(`${origin}${next}`);
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) {
      console.error('Error en auth/callback (otp)', error);
      return NextResponse.redirect(loginError);
    }
    return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(loginError);
}
