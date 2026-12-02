-- Enlaces de redes del pie de la landing.
-- Un valor vacío oculta esa red. El administrador los edita en Ajustes.

INSERT INTO public.app_settings (key, value, label)
SELECT v.key, v.value, v.label
FROM (
  VALUES
    ('social_instagram_url', '', 'Instagram'),
    ('social_tiktok_url', '', 'TikTok'),
    ('social_facebook_url', '', 'Facebook'),
    ('social_youtube_url', '', 'YouTube')
) AS v(key, value, label)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.app_settings AS existing
  WHERE existing.key = v.key
);
