'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  requestPasswordReset,
  type ForgotPasswordState,
} from '@/app/forgot-password/actions';
import { AuthShell } from '@/components/auth/AuthShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader } from '@/components/ui/loader';

const fieldClass =
  'h-11 border-white/10 bg-slate-900/60 text-white placeholder:text-slate-500 focus-visible:border-blue-500/60 focus-visible:ring-blue-500/30';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      className="h-11 w-full bg-blue-600 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] hover:bg-blue-500"
      disabled={pending}
    >
      {pending ? (
        <Loader variant="spinner" size="sm" label="Enviando enlace..." invert />
      ) : (
        'Enviar enlace de recuperación'
      )}
    </Button>
  );
}

export default function ForgotPasswordPage() {
  const initialState: ForgotPasswordState = {};
  const [state, formAction] = useActionState<ForgotPasswordState, FormData>(
    requestPasswordReset as (
      prevState: ForgotPasswordState,
      formData: FormData,
    ) => Promise<ForgotPasswordState>,
    initialState,
  );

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
      {state?.success ? (
        <div className="space-y-5">
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-100"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{state.success}</p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-md bg-blue-600 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] transition-colors hover:bg-blue-500"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      ) : (
        <form action={formAction} autoComplete="on" className="space-y-5" noValidate>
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
              className={fieldClass}
            />
          </div>

          {state?.error && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p>{state.error}</p>
            </div>
          )}

          <SubmitButton />
        </form>
      )}
    </AuthShell>
  );
}
