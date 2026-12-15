import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { mapAuthLinkRedirectError } from '@/lib/auth/password-recovery';
import { safeAuthNextPath } from '@/lib/auth/site-url';
import { ConfirmRecoveryForm } from './confirm-recovery-form';

type ConfirmSearchParams = {
  code?: string;
  token_hash?: string;
  type?: string;
  next?: string;
  error?: string;
  error_code?: string;
  error_description?: string;
};

export default async function ConfirmAuthPage({
  searchParams,
}: {
  searchParams: Promise<ConfirmSearchParams>;
}) {
  const params = await searchParams;
  const isRecovery = params.type === 'recovery' || params.next === '/reset-password';
  const next = safeAuthNextPath(params.next, isRecovery ? '/reset-password' : '/');
  const linkError = mapAuthLinkRedirectError(
    params.error,
    params.error_code,
    params.error_description,
  );

  return (
    <AuthShell
      title={isRecovery ? 'Restablecer contraseña' : 'Confirmar enlace'}
      description={
        isRecovery
          ? 'Tu correo a veces abre el enlace antes que tú y lo deja inservible. Confírmalo aquí para elegir una nueva contraseña.'
          : 'Confirma el enlace para continuar. Así no se gasta si tu correo lo abre solo.'
      }
      footer={
        isRecovery ? (
          <>
            <Link
              href="/forgot-password"
              className="font-semibold text-blue-400 underline-offset-4 transition-colors hover:text-blue-300 hover:underline"
            >
              Solicitar un nuevo enlace
            </Link>
            {' · '}
            <Link
              href="/login"
              className="font-semibold text-blue-400 underline-offset-4 transition-colors hover:text-blue-300 hover:underline"
            >
              Iniciar sesión
            </Link>
          </>
        ) : (
          <Link
            href="/login"
            className="font-semibold text-blue-400 underline-offset-4 transition-colors hover:text-blue-300 hover:underline"
          >
            Iniciar sesión
          </Link>
        )
      }
    >
      <ConfirmRecoveryForm
        code={params.code ?? ''}
        tokenHash={params.token_hash ?? ''}
        type={params.type ?? ''}
        next={next}
        linkError={linkError}
        isRecovery={isRecovery}
      />
    </AuthShell>
  );
}
