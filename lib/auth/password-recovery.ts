/**
 * Maps Supabase Auth recovery errors to clear Spanish copy.
 * Also returns a hint when the redirect URL must be allowlisted.
 */
export function mapPasswordRecoveryError(
  error: { message?: string; code?: string; status?: number } | null | undefined,
  redirectTo?: string,
): string {
  const message = (error?.message ?? '').toLowerCase();
  const code = error?.code ?? '';

  if (
    code === 'over_email_send_rate_limit' ||
    message.includes('rate limit') ||
    message.includes('only request this after')
  ) {
    return 'Se superó el límite de envío de correos. Espera unos minutos e inténtalo de nuevo.';
  }

  if (
    message.includes('redirect') ||
    message.includes('not allowed') ||
    message.includes('invalid redirect')
  ) {
    const tip = redirectTo
      ? ` Agrega esta URL en Supabase → Authentication → URL Configuration → Redirect URLs: ${redirectTo}`
      : ' Revisa Redirect URLs en Supabase (Authentication → URL Configuration).';
    return `La URL de retorno no está autorizada.${tip}`;
  }

  if (message.includes('invalid') && message.includes('email')) {
    return 'El correo electrónico no es válido.';
  }

  if (
    message.includes('error sending') ||
    message.includes('smtp') ||
    message.includes('mail')
  ) {
    return 'Supabase no pudo enviar el correo. Revisa el proveedor de email del proyecto (Authentication → Emails) o el límite del plan gratuito.';
  }

  // Auth API messages are usually safe to show and help diagnose config issues.
  if (error?.message?.trim()) {
    return error.message.trim();
  }

  return 'No se pudo enviar el correo de recuperación. Intenta de nuevo más tarde.';
}

export function buildPasswordRecoveryRedirectTo(origin: string): string {
  const base = origin.replace(/\/$/, '');
  return `${base}/auth/callback?next=${encodeURIComponent('/reset-password')}`;
}
