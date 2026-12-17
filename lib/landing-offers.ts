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

export type StoredLandingOffer = {
  name: string;
  tagline: string;
  priceLabel: string;
  includes: string[];
  ideal: string;
  cta: string;
  paymentLink: string | null;
};

export const LANDING_COPY_PLAN_KEYS: Record<LandingOfferKey, string> = {
  ganador: 'landing_copy_ganador',
  plataforma: 'landing_copy_plataforma',
};

export function isLandingCopyPlan(plan: { plan_key: string }): boolean {
  return (
    plan.plan_key === LANDING_COPY_PLAN_KEYS.ganador ||
    plan.plan_key === LANDING_COPY_PLAN_KEYS.plataforma
  );
}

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

export type StoredLandingOffers = {
  ganador: StoredLandingOffer | null;
  plataforma: StoredLandingOffer | null;
};

function filled(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function isGanadorPlan(plan: CoursePlan): boolean {
  if (isLandingCopyPlan(plan)) return false;
  return /ganador/i.test(`${plan.plan_key} ${plan.name}`);
}

function isPlataformaPlan(plan: CoursePlan): boolean {
  if (isLandingCopyPlan(plan)) return false;
  const label = `${plan.plan_key} ${plan.name}`;
  return /anual|plataforma|acceso anual/i.test(label) && !/ganador|vip/i.test(label);
}

function findPaymentPlan(plans: CoursePlan[], key: LandingOfferKey): CoursePlan | undefined {
  return plans.find((plan) =>
    plan.is_active !== false && (key === 'ganador' ? isGanadorPlan(plan) : isPlataformaPlan(plan))
  );
}

function withPlanPayment(base: LandingOffer, plan: CoursePlan | undefined): LandingOffer {
  return {
    ...base,
    paymentLink: plan?.payment_link?.trim() || null,
  };
}

function applyStored(base: LandingOffer, stored: StoredLandingOffer | null): LandingOffer {
  if (!stored) return base;
  return {
    ...base,
    name: stored.name,
    tagline: stored.tagline,
    priceLabel: stored.priceLabel,
    comparisonPrice: stored.priceLabel,
    includes: stored.includes,
    ideal: stored.ideal,
    cta: stored.cta,
    paymentLink: stored.paymentLink,
  };
}

export function parseStoredLandingOffer(value: string | null | undefined): StoredLandingOffer | null {
  if (!value?.trim()) return null;
  try {
    const raw = JSON.parse(value) as Record<string, unknown>;
    const name = filled(typeof raw.name === 'string' ? raw.name : '');
    const tagline = filled(typeof raw.tagline === 'string' ? raw.tagline : '');
    const priceLabel = filled(typeof raw.priceLabel === 'string' ? raw.priceLabel : '');
    const ideal = filled(typeof raw.ideal === 'string' ? raw.ideal : '');
    const cta = filled(typeof raw.cta === 'string' ? raw.cta : '');
    const includes = Array.isArray(raw.includes)
      ? raw.includes
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter(Boolean)
      : [];
    if (!name || !tagline || !priceLabel || !ideal || !cta || includes.length === 0) return null;
    const paymentLink =
      typeof raw.paymentLink === 'string' && raw.paymentLink.trim() ? raw.paymentLink.trim() : null;
    return { name, tagline, priceLabel, includes, ideal, cta, paymentLink };
  } catch {
    return null;
  }
}

export function storedOffersFromPlans(plans: CoursePlan[]): StoredLandingOffers {
  const ganador = plans.find((plan) => plan.plan_key === LANDING_COPY_PLAN_KEYS.ganador);
  const plataforma = plans.find((plan) => plan.plan_key === LANDING_COPY_PLAN_KEYS.plataforma);
  return {
    ganador: parseStoredLandingOffer(ganador?.description),
    plataforma: parseStoredLandingOffer(plataforma?.description),
  };
}

export function resolveLandingOffers(plans: CoursePlan[]): {
  ganador: LandingOffer;
  plataforma: LandingOffer;
} {
  const stored = storedOffersFromPlans(plans);
  const paymentPlans = plans.filter((plan) => !isLandingCopyPlan(plan));

  return {
    ganador: applyStored(
      withPlanPayment(DEFAULTS.ganador, findPaymentPlan(paymentPlans, 'ganador')),
      stored.ganador
    ),
    plataforma: applyStored(
      withPlanPayment(DEFAULTS.plataforma, findPaymentPlan(paymentPlans, 'plataforma')),
      stored.plataforma
    ),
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
