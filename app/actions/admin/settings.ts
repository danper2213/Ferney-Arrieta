'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { isSocialSettingKey, normalizeSocialUrl, socialSettingByKey } from '@/lib/social-links';

export type UpdateSettingResult = {
  success: boolean;
  error?: string;
};

export async function updateSetting(
  key: string,
  newValue: string
): Promise<UpdateSettingResult> {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'No autorizado. Inicia sesión.' };
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return { success: false, error: 'No se pudo verificar tu rol.' };
    }

    const role = (profile as { role?: string }).role;
    if (role !== 'master') {
      return { success: false, error: 'Solo el administrador (master) puede modificar la configuración.' };
    }

    let valueToStore = newValue;
    if (isSocialSettingKey(key)) {
      const normalized = normalizeSocialUrl(newValue);
      const label = socialSettingByKey(key)?.label ?? 'esa red';
      if (!normalized.ok) {
        return {
          success: false,
          error: `El enlace de ${label} no es válido. Pega la URL completa, por ejemplo https://www.instagram.com/tu-cuenta`,
        };
      }
      valueToStore = normalized.value;
    }

    const { data: updated, error: updateError } = await supabase
      .from('app_settings')
      .update({ value: valueToStore })
      .eq('key', key)
      .select('key');

    if (updateError) {
      console.error('Error al actualizar configuración:', updateError);
      const err = updateError as { message?: string; details?: string };
      return {
        success: false,
        error: err?.message || err?.details || 'Error al guardar la configuración.',
      };
    }

    if ((updated ?? []).length === 0 && isSocialSettingKey(key)) {
      const social = socialSettingByKey(key);
      if (!social) {
        return { success: false, error: `No existe la configuración "${key}".` };
      }

      const { error: insertError } = await supabase.from('app_settings').insert({
        key,
        value: valueToStore,
        label: social.label,
      });

      if (insertError) {
        console.error('Error al crear configuración de red social:', insertError);
        const err = insertError as { message?: string; details?: string };
        return {
          success: false,
          error: err?.message || err?.details || 'Error al guardar el enlace de la red social.',
        };
      }
    }

    revalidatePath('/admin/settings');
    revalidatePath('/');

    return { success: true };
  } catch (error) {
    console.error('Error inesperado en updateSetting:', error);
    return { success: false, error: 'Error inesperado al guardar la configuración.' };
  }
}

export type SaveSettingsResult = {
  success: boolean;
  error?: string;
};

/** Guarda múltiples configuraciones desde FormData. Keys deben venir en formData.get('_keys') como "key1,key2". */
export async function saveSettings(formData: FormData): Promise<SaveSettingsResult> {
  const keysStr = formData.get('_keys');
  if (typeof keysStr !== 'string' || !keysStr.trim()) {
    return { success: false, error: 'No se recibieron claves de configuración.' };
  }
  const keys = keysStr.split(',').map((k) => k.trim()).filter(Boolean);
  for (const key of keys) {
    const value = formData.get(key);
    const result = await updateSetting(key, value != null ? String(value) : '');
    if ('error' in result && result.error) return { success: false, error: result.error };
  }
  return { success: true };
}
