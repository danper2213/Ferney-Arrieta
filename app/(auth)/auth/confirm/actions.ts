'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { EmailOtpType } from '@supabase/supabase-js';
import {
  mapAuthLinkOpenError,
  parseAuthLinkType,
} from '@/lib/auth/password-recovery';
import { safeAuthNextPath } from '@/lib/auth/site-url';
import { createSupabaseForAction } from '@/lib/supabase/action-client';
import {
  getSupabasePublicEnv,
  MISSING_SUPABASE_ENV_MESSAGE,
} from '@/lib/supabase/env';

export type ConfirmRecoveryState = {
  error?: string;
};

export async function confirmRecoveryLink(
  _prevState: ConfirmRecoveryState,
  formData: FormData,
): Promise<ConfirmRecoveryState> {
  const code = String(formData.get('code') ?? '').trim();
  const tokenHash = String(formData.get('tokenHash') ?? '').trim();
  const requestedNext = String(formData.get('next') ?? '');
  const parsedType = parseAuthLinkType(String(formData.get('type') ?? ''));
  const next = safeAuthNextPath(
    requestedNext,
    parsedType === 'recovery' ? '/reset-password' : '/',
  );
  const type = (parsedType ??
    (next === '/reset-password' ? 'recovery' : null)) as EmailOtpType | null;

  if (!code && !tokenHash) {
    return {
      error: 'Este enlace está incompleto. Solicita uno nuevo desde recuperar contraseña.',
    };
  }

  if (tokenHash && !type) {
    return {
      error: 'Este enlace está incompleto. Solicita uno nuevo desde recuperar contraseña.',
    };
  }

  const env = getSupabasePublicEnv();
  if (!env) {
    console.error(MISSING_SUPABASE_ENV_MESSAGE);
    return {
      error: 'Error de configuración del servidor. Contacta al administrador.',
    };
  }

  const cookieStore = await cookies();
  const supabase = createSupabaseForAction(env.url, env.key, cookieStore);

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) {
      console.error('Error al verificar enlace de recuperación', {
        code: error.code,
        message: error.message,
      });
      return { error: mapAuthLinkOpenError(error) };
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error('Error al canjear código de recuperación', {
        code: error.code,
        message: error.message,
      });
      return { error: mapAuthLinkOpenError(error) };
    }
  }

  redirect(next);
}
