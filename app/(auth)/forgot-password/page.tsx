'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  buildPasswordRecoveryRedirectTo,
  mapPasswordRecoveryError,
} from '@/lib/auth/password-recovery';
import { AuthShell } from '@/components/auth/AuthShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader } from '@/components/ui/loader';

const fieldClass =
  'h-11 border-white/10 bg-slate-900/60 text-white placeholder:text-slate-500 focus-visible:border-blue-500/60 focus-visible:ring-blue-500/30';

const SUCCESS_MESSAGE =
  'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña. Ábrelo y pulsa Continuar. Revisa también la carpeta de spam.';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('El correo electrónico es obligatorio.');
      return;
    }

    const origin = window.location.origin;
    const redirectTo = buildPasswordRecoveryRedirectTo(origin);

    startTransition(async () => {
      try {
        const supabase = createClient();
        // Client-side keeps the PKCE code verifier in this browser for the email link.
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          trimmed,
          { redirectTo },
        );

        if (resetError) {
          console.error('Error al solicitar recuperación de contraseña', {
            resetError,
            redirectTo,
          });
          setError(mapPasswordRecoveryError(resetError, redirectTo));
          return;
        }

        setSuccess(SUCCESS_MESSAGE);
      } catch (err) {
        console.error('Error inesperado en recuperación de contraseña', err);
        setError(
          'No se pudo enviar el correo de recuperación. Intenta de nuevo más tarde.',
        );
      }
    });
  }

  return (
    <AuthShell
      title="Recuperar contraseña"
      description="Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña."
      footer={
        <>
          ¿La recordaste?{' '}
          <Link
            href="/login"
            className="font-semibold text-blue-400 underline-offset-4 transition-colors hover:text-blue-300 hover:underline"
          >
            Volver a iniciar sesión
          </Link>
        </>
      }
    >
      {success ? (
        <div className="space-y-5">
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-100"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{success}</p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-md bg-blue-600 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] transition-colors hover:bg-blue-500"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} autoComplete="on" className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email" className="text-slate-200">
              Correo electrónico
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              placeholder="tu@correo.com"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
            />
          </div>

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p className="break-words">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            className="h-11 w-full bg-blue-600 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] hover:bg-blue-500"
            disabled={isPending}
          >
            {isPending ? (
              <Loader variant="spinner" size="sm" label="Enviando enlace..." invert />
            ) : (
              'Enviar enlace de recuperación'
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
