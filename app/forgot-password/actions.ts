'use server';

import { cookies } from 'next/headers';
import { createSupabaseForAction } from '@/lib/supabase/action-client';
import {
  getSupabasePublicEnv,
  MISSING_SUPABASE_ENV_MESSAGE,
} from '@/lib/supabase/env';
import { getSiteOrigin } from '@/lib/auth/site-url';

export type ForgotPasswordState = {
  error?: string;
  success?: string;
};

export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();

  if (!email) {
    return { error: 'El correo electrónico es obligatorio.' };
  }

  const env = getSupabasePublicEnv();

  if (!env) {
    console.error(MISSING_SUPABASE_ENV_MESSAGE);

    return {
      error:
        'Error de configuración del servidor. Por favor, contacta al administrador.',
    };
  }

  const cookieStore = await cookies();
  const supabase = createSupabaseForAction(env.url, env.key, cookieStore);
  const origin = await getSiteOrigin();
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent('/reset-password')}`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    console.error('Error al solicitar recuperación de contraseña', error);

    if (error.code === 'over_email_send_rate_limit') {
      return {
        error:
          'Se superó el límite de envío de correos. Espera unos minutos e inténtalo de nuevo.',
      };
    }

    // Mensaje genérico: no revelar si el correo existe.
    return {
      error:
        'No se pudo enviar el correo de recuperación. Intenta de nuevo más tarde.',
    };
  }

  return {
    success:
      'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y spam.',
  };
}
