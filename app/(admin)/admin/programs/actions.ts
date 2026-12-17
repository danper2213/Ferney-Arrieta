'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getCoursePlans } from '@/app/(admin)/admin/courses/[courseId]/course-plans-actions';
import { normalizePlanFeatures } from '@/lib/course-plans';
import { findLandingPlan, type LandingOfferKey } from '@/lib/landing-offers';
import { isMissingColumnError, isMissingRelationError } from '@/lib/supabase/schema-fallback';

const programSchema = z.object({
  planId: z.string().trim().min(1).nullable(),
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  tagline: z.string().trim().min(1, 'Escribe un subtítulo').max(160),
  priceLabel: z.string().trim().min(1, 'Escribe el precio').max(60),
  includes: z.array(z.string().trim().min(1).max(180)).min(1, 'Agrega al menos un beneficio').max(20),
  ideal: z.string().trim().min(1, 'Escribe para quién es el programa').max(1000),
  cta: z.string().trim().min(2, 'Escribe el texto del botón').max(80),
  paymentLink: z.union([z.literal(''), z.string().trim().url('El enlace de pago no es válido')]),
});

const payloadSchema = z.object({
  courseId: z.string().trim().min(1),
  ganador: programSchema,
  plataforma: programSchema,
});

export type LandingProgramInput = z.infer<typeof programSchema>;

export type SaveLandingProgramsResult =
  | { success: true; warning?: string }
  | { error: string };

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

function rowFromInput(
  courseId: string,
  key: LandingOfferKey,
  input: LandingProgramInput,
  orderIndex: number
) {
  return {
    course_id: courseId,
    plan_key: key,
    name: input.name,
    tagline: input.tagline,
    description: input.ideal,
    features: normalizePlanFeatures(input.includes),
    price_label: input.priceLabel,
    payment_link: input.paymentLink.trim() || null,
    cta_label: input.cta,
    is_active: true,
    is_highlighted: key === 'ganador',
    order_index: orderIndex,
    updated_at: new Date().toISOString(),
  };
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

  const { courseId, ganador, plataforma } = parsed.data;
  const existing = await getCoursePlans(courseId);
  let ctaColumnMissing = false;

  const saveOne = async (key: LandingOfferKey, program: LandingProgramInput, orderIndex: number) => {
    const matched =
      (program.planId ? existing.find((plan) => plan.id === program.planId) : undefined) ??
      findLandingPlan(existing, key);
    const row = rowFromInput(courseId, key, program, matched?.order_index ?? orderIndex);

    const write = async (includeCta: boolean) => {
      const { cta_label: ctaLabel, plan_key: planKey, course_id: courseIdValue, ...editable } = row;
      const shared = includeCta ? { ...editable, cta_label: ctaLabel } : editable;

      if (matched) {
        return auth.supabase!.from('course_plans').update(shared).eq('id', matched.id);
      }

      return auth.supabase!.from('course_plans').insert({
        ...shared,
        plan_key: planKey,
        course_id: courseIdValue,
      });
    };

    let result = await write(!ctaColumnMissing);
    if (result.error && isMissingColumnError(result.error) && !ctaColumnMissing) {
      ctaColumnMissing = true;
      result = await write(false);
    }

    if (result.error) {
      if (isMissingRelationError(result.error)) {
        return 'Aplica la migración de course_plans en Supabase antes de guardar los programas.';
      }
      console.error('saveLandingPrograms:', result.error);
      return `No se pudo guardar ${program.name}`;
    }

    return null;
  };

  const ganadorError = await saveOne('ganador', ganador, 0);
  if (ganadorError) return { error: ganadorError };
  const plataformaError = await saveOne('plataforma', plataforma, 1);
  if (plataformaError) return { error: plataformaError };

  revalidatePath('/');
  revalidatePath('/admin/programs');
  revalidatePath(`/admin/courses/${courseId}`);

  if (ctaColumnMissing) {
    return {
      success: true,
      warning:
        'Se guardó la información, excepto el texto de los botones. Aplica la migración 20261217180000_course_plans_cta_label.sql en Supabase.',
    };
  }

  return { success: true };
}
