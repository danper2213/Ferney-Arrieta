-- Texto del botón de compra de cada plan en la landing
ALTER TABLE public.course_plans
  ADD COLUMN IF NOT EXISTS cta_label text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.course_plans.cta_label IS
  'Texto del botón de compra mostrado en la landing (ej. Quiero el Programa Ganador).';
