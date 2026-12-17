'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { LANDING_COPY_PLAN_KEYS, type LandingOfferKey } from '@/lib/landing-offers';
import { isMissingColumnError, isMissingRelationError } from '@/lib/supabase/schema-fallback';

const paymentLinkSchema = z
  .string()
  .trim()
  .max(500, 'El enlace de pago es demasiado largo')
  .refine((value) => {
    if (!value) return true;
    try {
      const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      const url = new URL(withProtocol);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'El enlace de pago no es válido');

const programSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  tagline: z.string().trim().min(1, 'Escribe un subtítulo').max(160),
  priceLabel: z.string().trim().min(1, 'Escribe el precio').max(80),
  includes: z.array(z.string().trim().min(1).max(240)).min(1, 'Agrega al menos un beneficio').max(20),
  ideal: z.string().trim().min(1, 'Escribe para quién es el programa').max(2000),
  cta: z.string().trim().min(2, 'Escribe el texto del botón').max(80),
  paymentLink: paymentLinkSchema,
});

const payloadSchema = z.object({
  courseId: z.string().trim().min(1),
  ganador: programSchema,
  plataforma: programSchema,
});

export type LandingProgramInput = z.infer<typeof programSchema>;

export type SaveLandingProgramsResult = { success: true } | { error: string };

async function requireMaster() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'No autenticado' as const, supabase: null };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'master') {
    return { error: 'No autorizado' as const, supabase: null };
  }

  return { error: null, supabase };
}

function normalizePaymentLink(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function serialize(input: LandingProgramInput) {
  return JSON.stringify({
    name: input.name,
    tagline: input.tagline,
    priceLabel: input.priceLabel,
    includes: input.includes,
    ideal: input.ideal,
    cta: input.cta,
    paymentLink: normalizePaymentLink(input.paymentLink),
  });
}

function dbMessage(error: { message?: string } | null) {
  const message = error?.message ?? '';
  if (/value too long|character varying/i.test(message)) {
    return 'El texto es demasiado largo para guardarlo.';
  }
  if (/row-level security|permission denied/i.test(message)) {
    return 'No tienes permiso para guardar los programas.';
  }
  return 'No se pudieron guardar los programas. Intenta de nuevo.';
}

export async function saveLandingPrograms(
  input: z.infer<typeof payloadSchema>
): Promise<SaveLandingProgramsResult> {
  const auth = await requireMaster();
  if (auth.error || !auth.supabase) return { error: auth.error ?? 'No autorizado' };

  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  const { courseId } = parsed.data;
  const entries: Array<[LandingOfferKey, LandingProgramInput, number]> = [
    ['ganador', parsed.data.ganador, 80],
    ['plataforma', parsed.data.plataforma, 81],
  ];

  for (const [key, program, orderIndex] of entries) {
    const row = {
      course_id: courseId,
      plan_key: LANDING_COPY_PLAN_KEYS[key],
      name: 'Oferta de la página de inicio',
      tagline: '',
      description: serialize(program),
      features: [] as string[],
      payment_link: null,
      badge: null,
      is_highlighted: false,
      is_active: true,
      order_index: orderIndex,
      price_label: '',
      updated_at: new Date().toISOString(),
    };

    const payloadWithoutOptional = () => ({
      course_id: row.course_id,
      plan_key: row.plan_key,
      name: row.name,
      tagline: row.tagline,
      description: row.description,
      features: row.features,
      payment_link: row.payment_link,
      badge: row.badge,
      is_highlighted: row.is_highlighted,
      is_active: row.is_active,
      order_index: row.order_index,
    });

    const { data: existing, error: existingError } = await auth.supabase
      .from('course_plans')
      .select('id')
      .eq('course_id', courseId)
      .eq('plan_key', row.plan_key)
      .maybeSingle();

    if (existingError && !isMissingRelationError(existingError)) {
      console.error('saveLandingPrograms lookup:', existingError);
      return { error: dbMessage(existingError) };
    }

    const write = (payload: Record<string, unknown>) =>
      existing?.id
        ? auth.supabase!.from('course_plans').update(payload).eq('id', existing.id)
        : auth.supabase!.from('course_plans').insert(payload);

    let result = await write(row);
    if (result.error && isMissingColumnError(result.error)) {
      result = await write(payloadWithoutOptional());
    }

    if (result.error) {
      console.error('saveLandingPrograms:', result.error);
      if (isMissingRelationError(result.error)) {
        return { error: 'Aplica la migración de course_plans en Supabase antes de guardar.' };
      }
      return { error: dbMessage(result.error) };
    }
  }

  revalidatePath('/');
  revalidatePath('/admin/programs');
  revalidatePath(`/admin/courses/${courseId}`);
  return { success: true };
}
