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

/**
 * Supabase treat localhost and 127.0.0.1 as different hosts.
 * Prefer localhost so local Redirect URLs configured as http://localhost:3000/... match.
 */
export function normalizeAuthOrigin(origin: string): string {
  try {
    const url = new URL(origin);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
    }
    return url.origin;
  } catch {
    return origin.replace(/\/$/, '');
  }
}

export function buildPasswordRecoveryRedirectTo(origin: string): string {
  const base = normalizeAuthOrigin(origin).replace(/\/$/, '');
  // The email must link here with token_hash, not {{ .ConfirmationURL }}.
  // ConfirmationURL is PKCE: it only opens in the browser that requested the
  // email, and inbox scanners consume it before the person clicks.
  return `${base}/auth/callback?next=${encodeURIComponent('/reset-password')}`;
}

const AUTH_LINK_TYPES = new Set([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

export function parseAuthLinkType(value: string | null | undefined): string | null {
  if (!value || !AUTH_LINK_TYPES.has(value)) return null;
  return value;
}

/**
 * Supabase redirects failed email links back with error, error_code and
 * error_description. Map those (and verifyOtp / exchangeCode errors) to Spanish.
 */
export function mapAuthLinkOpenError(
  error: { message?: string; code?: string } | null | undefined,
): string {
  const message = (error?.message ?? '').toLowerCase();
  const code = (error?.code ?? '').toLowerCase();

  if (
    code.includes('pkce') ||
    message.includes('code verifier') ||
    message.includes('code challenge') ||
    message.includes('both auth code and code verifier')
  ) {
    return 'Este enlace solo se puede abrir en el mismo navegador donde pediste el cambio. Ábrelo ahí, o solicita uno nuevo y usa el botón del correo.';
  }

  if (
    code === 'otp_expired' ||
    message.includes('expired') ||
    message.includes('invalid') ||
    message.includes('already') ||
    message.includes('not found')
  ) {
    return 'Este enlace ya no es válido. Pudo vencer, o tu correo lo abrió antes que tú. Solicita uno nuevo y pulsa el botón del mensaje, sin dejar que el correo lo abra solo.';
  }

  return 'No se pudo abrir el enlace. Solicita uno nuevo desde recuperar contraseña.';
}

export function mapAuthLinkRedirectError(
  error: string | undefined,
  errorCode: string | undefined,
  errorDescription: string | undefined,
): string | null {
  if (!error && !errorCode && !errorDescription) return null;
  return mapAuthLinkOpenError({
    message: errorDescription || error,
    code: errorCode,
  });
}
