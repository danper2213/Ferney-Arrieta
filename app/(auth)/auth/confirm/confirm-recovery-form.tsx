'use client';

import Link from 'next/link';
import { useActionState, useEffect, useSyncExternalStore } from 'react';
import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { AlertCircle } from 'lucide-react';
import {
  confirmRecoveryLink,
  type ConfirmRecoveryState,
} from '@/app/(auth)/auth/confirm/actions';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { createClient } from '@/lib/supabase/client';

type ConfirmRecoveryFormProps = {
  code: string;
  tokenHash: string;
  type: string;
  next: string;
  linkError: string | null;
  isRecovery: boolean;
};

function ContinueButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      className="h-11 w-full bg-blue-600 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] hover:bg-blue-500"
      disabled={pending}
    >
      {pending ? (
        <Loader variant="spinner" size="sm" label="Abriendo enlace..." invert />
      ) : (
        label
      )}
    </Button>
  );
}

function readLocationHash(): string {
  return window.location.hash;
}

export function ConfirmRecoveryForm({
  code,
  tokenHash,
  type,
  next,
  linkError,
  isRecovery,
}: ConfirmRecoveryFormProps) {
  const [state, formAction] = useActionState<ConfirmRecoveryState, FormData>(
    confirmRecoveryLink,
    {},
  );
  const hash = useSyncExternalStore(emptySubscribe, readLocationHash, emptySnapshot);
  const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');
  const [hashError, setHashError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !refreshToken || hashError) return;

    let cancelled = false;

    try {
      const supabase = createClient();
      void supabase.auth
        .setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error }) => {
          if (cancelled) return;
          if (error) {
            console.error('Error al abrir sesión del enlace', error);
            setHashError(
              'No se pudo abrir el enlace. Solicita uno nuevo desde recuperar contraseña.',
            );
            return;
          }
          window.location.assign(next);
        });
    } catch (error) {
      console.error('Error al preparar el cliente de auth', error);
      queueMicrotask(() => {
        if (!cancelled) {
          setHashError('Error de configuración del servidor. Contacta al administrador.');
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [accessToken, refreshToken, hashError, next]);

  if (accessToken && refreshToken && !hashError) {
    return (
      <div className="flex justify-center py-6">
        <Loader variant="spinner" size="md" label="Abriendo enlace..." className="text-slate-300" />
      </div>
    );
  }

  const error = state.error ?? hashError ?? linkError;
  const hasServerToken = Boolean(code || tokenHash);
  const continueLabel = isRecovery ? 'Continuar y elegir contraseña' : 'Continuar';

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error}</p>
        </div>
      )}

      {hasServerToken && !linkError ? (
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="code" value={code} />
          <input type="hidden" name="tokenHash" value={tokenHash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={next} />
          <p className="text-sm leading-relaxed text-slate-300">
            {isRecovery
              ? 'Pulsa el botón para abrir el enlace y elegir tu nueva contraseña. Si no pediste este cambio, cierra esta página.'
              : 'Pulsa el botón para confirmar este enlace e ingresar a tu cuenta.'}
          </p>
          <ContinueButton label={continueLabel} />
        </form>
      ) : (
        <Link
          href={isRecovery ? '/forgot-password' : '/login'}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-blue-600 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] transition-colors hover:bg-blue-500"
        >
          {isRecovery ? 'Solicitar un nuevo enlace' : 'Ir a iniciar sesión'}
        </Link>
      )}
    </div>
  );
}

function emptySubscribe() {
  return () => {};
}

function emptySnapshot() {
  return '';
}
