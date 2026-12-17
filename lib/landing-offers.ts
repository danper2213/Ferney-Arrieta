import type { CoursePlan } from '@/lib/course-plans';

export type LandingOfferKey = 'ganador' | 'plataforma';

export type LandingOffer = {
  key: LandingOfferKey;
  name: string;
  tagline: string;
  priceLabel: string;
  comparisonPrice: string;
  paymentLink: string | null;
  includes: string[];
  ideal: string;
  cta: string;
};

const GANADOR_INCLUDES = [
  'Acceso a los 4 módulos',
  'Escalas',
  'Bajo',
  'Técnica, secretos y velocidad',
  'Canciones',
  '4 clases virtuales en vivo al mes',
  'Clases los sábados a las 2:30 p. m., hora Colombia',
  'Una estructura para avanzar acompañado',
];

const PLATAFORMA_INCLUDES = [
  'Acceso a los 4 módulos',
  'Escalas',
  'Bajo',
  'Técnica, secretos y velocidad',
  'Canciones',
  'Acceso durante un año',
  'Aprende cuando quieras',
  'Repasa las clases las veces que necesites',
];

const DEFAULT_GANADOR: LandingOffer = {
  key: 'ganador',
  name: 'Programa Ganador',
  tagline: 'Pago mensual · plataforma + acompañamiento en vivo',
  priceLabel: '$300.000 / mes',
  comparisonPrice: '$300.000 / mes',
  paymentLink: null,
  includes: GANADOR_INCLUDES,
  ideal:
    'Ideal si quieres aprender con el contenido grabado pero además quieres tener clases en vivo para resolver dudas y seguir avanzando.',
  cta: 'Quiero el Programa Ganador',
};

const DEFAULT_PLATAFORMA: LandingOffer = {
  key: 'plataforma',
  name: 'Plataforma',
  tagline: 'Aprende a tu propio ritmo',
  priceLabel: '$500.000 / año',
  comparisonPrice: '$500.000 / año',
  paymentLink: null,
  includes: PLATAFORMA_INCLUDES,
  ideal: 'Ideal si tienes disciplina y prefieres aprender de manera independiente.',
  cta: 'Quiero la Plataforma',
};

const DEFAULTS: Record<LandingOfferKey, LandingOffer> = {
  ganador: DEFAULT_GANADOR,
  plataforma: DEFAULT_PLATAFORMA,
};

function filled(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function isGanadorPlan(plan: CoursePlan): boolean {
  if (plan.plan_key === 'ganador') return true;
  return /ganador/i.test(`${plan.plan_key} ${plan.name}`);
}

function isPlataformaPlan(plan: CoursePlan): boolean {
  if (plan.plan_key === 'plataforma') return true;
  const label = `${plan.plan_key} ${plan.name}`;
  return /anual|plataforma|acceso anual/i.test(label) && !/ganador|vip/i.test(label);
}

export function findLandingPlan(
  plans: CoursePlan[],
  key: LandingOfferKey
): CoursePlan | undefined {
  const matches = plans.filter((plan) =>
    key === 'ganador' ? isGanadorPlan(plan) : isPlataformaPlan(plan)
  );
  return matches.find((plan) => plan.is_active) ?? matches[0];
}

function withPlan(base: LandingOffer, plan: CoursePlan | undefined): LandingOffer {
  if (!plan || plan.is_active === false) {
    return { ...base, paymentLink: null };
  }

  return {
    ...base,
    name: filled(plan.name) ?? base.name,
    tagline: filled(plan.tagline) ?? base.tagline,
    priceLabel: filled(plan.price_label) ?? base.priceLabel,
    comparisonPrice: filled(plan.price_label) ?? base.comparisonPrice,
    paymentLink: filled(plan.payment_link),
    includes: plan.features.length > 0 ? plan.features : base.includes,
    ideal: filled(plan.description) ?? base.ideal,
    cta: filled(plan.cta_label) ?? base.cta,
  };
}

export function resolveLandingOffers(plans: CoursePlan[]): {
  ganador: LandingOffer;
  plataforma: LandingOffer;
} {
  const activePlans = plans.filter((plan) => plan.is_active !== false);

  return {
    ganador: withPlan(DEFAULTS.ganador, findLandingPlan(activePlans, 'ganador')),
    plataforma: withPlan(DEFAULTS.plataforma, findLandingPlan(activePlans, 'plataforma')),
  };
}

export function pickLandingCourse<T extends { title: string; slug: string; is_published?: boolean }>(
  courses: T[]
): T | null {
  const published = courses.filter((course) => course.is_published !== false);
  const pool = published.length > 0 ? published : courses;
  return (
    pool.find((course) => /domina|acorde[oó]n/i.test(`${course.slug} ${course.title}`)) ??
    pool[0] ??
    null
  );
}
