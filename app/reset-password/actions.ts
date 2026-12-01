'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSupabaseForAction } from '@/lib/supabase/action-client';
import {
  getSupabasePublicEnv,
  MISSING_SUPABASE_ENV_MESSAGE,
} from '@/lib/supabase/env';

export type ResetPasswordState = {
  error?: string;
};

export async function resetPassword(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState | void> {
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!password || !confirmPassword) {
    return { error: 'Completa ambos campos de contraseña.' };
  }

  if (password.length < 6) {
    return { error: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  if (password !== confirmPassword) {
    return { error: 'Las contraseñas no coinciden.' };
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

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error:
        'El enlace de recuperación no es válido o ya expiró. Solicita uno nuevo.',
    };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    console.error('Error al restablecer contraseña', error);

    return {
      error: error.message || 'No se pudo actualizar la contraseña. Intenta de nuevo.',
    };
  }

  // Cierra la sesión de recuperación para forzar un login limpio.
  await supabase.auth.signOut();

  redirect('/login?message=Contraseña actualizada. Ya puedes iniciar sesión.');
}
