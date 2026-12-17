'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { LANDING_OFFER_SETTING_KEYS, type LandingOfferKey } from '@/lib/landing-offers';

const programSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  tagline: z.string().trim().min(1, 'Escribe un subtítulo').max(160),
  priceLabel: z.string().trim().min(1, 'Escribe el precio').max(60),
  includes: z.array(z.string().trim().min(1).max(180)).min(1, 'Agrega al menos un beneficio').max(20),
  ideal: z.string().trim().min(1, 'Escribe para quién es el programa').max(1000),
  cta: z.string().trim().min(2, 'Escribe el texto del botón').max(80),
  paymentLink: z.union([z.literal(''), z.string().trim().url('El enlace de pago no es válido')]),
});

const payloadSchema = z.object({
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

function serialize(input: LandingProgramInput) {
  return JSON.stringify({
    name: input.name,
    tagline: input.tagline,
    priceLabel: input.priceLabel,
    includes: input.includes,
    ideal: input.ideal,
    cta: input.cta,
    paymentLink: input.paymentLink.trim() || null,
  });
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

  const entries: Array<[LandingOfferKey, LandingProgramInput]> = [
    ['ganador', parsed.data.ganador],
    ['plataforma', parsed.data.plataforma],
  ];

  for (const [key, program] of entries) {
    const settingKey = LANDING_OFFER_SETTING_KEYS[key];
    const value = serialize(program);
    const label = key === 'ganador' ? 'Programa Ganador' : 'Plataforma';

    const { data: updated, error: updateError } = await auth.supabase
      .from('app_settings')
      .update({ value })
      .eq('key', settingKey)
      .select('key');

    if (updateError) {
      console.error('saveLandingPrograms update:', updateError);
      return { error: `No se pudo guardar ${program.name}` };
    }

    if ((updated ?? []).length === 0) {
      const { error: insertError } = await auth.supabase.from('app_settings').insert({
        key: settingKey,
        value,
        label,
      });
      if (insertError) {
        console.error('saveLandingPrograms insert:', insertError);
        return { error: `No se pudo guardar ${program.name}` };
      }
    }
  }

  revalidatePath('/');
  revalidatePath('/admin/programs');
  return { success: true };
}
