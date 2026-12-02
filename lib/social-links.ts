export type SocialPlatform = 'instagram' | 'tiktok' | 'facebook' | 'youtube';

export type SocialLink = {
  platform: SocialPlatform;
  label: string;
  href: string;
};

export type SocialSettingDefinition = {
  platform: SocialPlatform;
  key: string;
  label: string;
  placeholder: string;
};

/** Orden en el pie y en Ajustes: Instagram, TikTok, Facebook y YouTube. */
export const SOCIAL_SETTINGS: readonly SocialSettingDefinition[] = [
  {
    platform: 'instagram',
    key: 'social_instagram_url',
    label: 'Instagram',
    placeholder: 'https://www.instagram.com/tu-cuenta',
  },
  {
    platform: 'tiktok',
    key: 'social_tiktok_url',
    label: 'TikTok',
    placeholder: 'https://www.tiktok.com/@tu-cuenta',
  },
  {
    platform: 'facebook',
    key: 'social_facebook_url',
    label: 'Facebook',
    placeholder: 'https://www.facebook.com/tu-pagina',
  },
  {
    platform: 'youtube',
    key: 'social_youtube_url',
    label: 'YouTube',
    placeholder: 'https://www.youtube.com/@tu-canal',
  },
] as const;

const SOCIAL_KEYS = new Set(SOCIAL_SETTINGS.map((item) => item.key));

export function isSocialSettingKey(key: string): boolean {
  return SOCIAL_KEYS.has(key);
}

export function socialSettingByKey(key: string): SocialSettingDefinition | undefined {
  return SOCIAL_SETTINGS.find((item) => item.key === key);
}

/**
 * Acepta una URL http(s) o un dominio sin protocolo.
 * Vacío es válido: esa red no se muestra en el pie.
 */
export function normalizeSocialUrl(
  raw: string
): { ok: true; value: string } | { ok: false } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    return { ok: false };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false };
  if (!url.hostname.includes('.')) return { ok: false };
  if (url.username || url.password) return { ok: false };

  return { ok: true, value: url.toString() };
}

export function resolveSocialLinks(
  rows: Array<{ key: string; value: string | null | undefined }>
): SocialLink[] {
  const byKey = new Map(rows.map((row) => [row.key, row.value ?? '']));
  const links: SocialLink[] = [];

  for (const setting of SOCIAL_SETTINGS) {
    const normalized = normalizeSocialUrl(byKey.get(setting.key) ?? '');
    if (!normalized.ok || !normalized.value) continue;
    links.push({
      platform: setting.platform,
      label: setting.label,
      href: normalized.value,
    });
  }

  return links;
}

type SettingRow = { key: string; value: string; label: string };

/** Separa ajustes generales de las cuatro redes, siempre en el orden del pie. */
export function partitionAppSettings(rows: SettingRow[]): {
  general: SettingRow[];
  social: SettingRow[];
} {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const social = SOCIAL_SETTINGS.map((item) => {
    const existing = byKey.get(item.key);
    return {
      key: item.key,
      value: existing?.value ?? '',
      label: existing?.label?.trim() || item.label,
    };
  });
  const general = rows.filter((row) => !SOCIAL_KEYS.has(row.key));
  return { general, social };
}
