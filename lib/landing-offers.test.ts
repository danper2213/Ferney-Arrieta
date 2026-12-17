import { describe, expect, it } from 'vitest';
import type { CoursePlan } from '@/lib/course-plans';
import { LANDING_COPY_PLAN_KEYS, resolveLandingOffers, type StoredLandingOffer } from '@/lib/landing-offers';

function plan(overrides: Partial<CoursePlan>): CoursePlan {
  return {
    id: 'plan-1',
    course_id: 'course-1',
    plan_key: 'ganador',
    name: 'Programa Ganador',
    tagline: '',
    description: '',
    features: [],
    price_label: '',
    payment_link: null,
    cta_label: '',
    badge: null,
    is_highlighted: false,
    is_active: true,
    order_index: 0,
    ...overrides,
  };
}

const storedGanador: StoredLandingOffer = {
  name: 'Ganador editado',
  tagline: 'Nuevo subtítulo',
  priceLabel: '$10 / mes',
  includes: ['Clase editada'],
  ideal: 'Para quien ya guardó el texto.',
  cta: 'Quiero este',
  paymentLink: 'https://pay.example/editado',
};

describe('resolveLandingOffers', () => {
  it('keeps the original landing copy when plans have other text', () => {
    const offers = resolveLandingOffers([
      plan({
        name: 'Ganador Plus',
        tagline: 'Con clases en vivo',
        description: 'Texto de mentoría',
        features: ['Mentorías grupales'],
        price_label: '$1',
        payment_link: 'https://pay.example/ganador',
        cta_label: 'Otro botón',
      }),
      plan({
        id: 'plan-2',
        plan_key: 'anual',
        name: 'Acceso Anual',
        features: ['12 meses'],
        price_label: '$2',
        payment_link: 'https://pay.example/anual',
      }),
    ]);

    expect(offers.ganador.name).toBe('Programa Ganador');
    expect(offers.ganador.priceLabel).toBe('$300.000 / mes');
    expect(offers.ganador.includes).toContain('4 clases virtuales en vivo al mes');
    expect(offers.ganador.cta).toBe('Quiero el Programa Ganador');
    expect(offers.ganador.paymentLink).toBe('https://pay.example/ganador');
    expect(offers.ganador.includes).not.toContain('Mentorías grupales');
    expect(offers.plataforma.name).toBe('Plataforma');
    expect(offers.plataforma.priceLabel).toBe('$500.000 / año');
    expect(offers.plataforma.paymentLink).toBe('https://pay.example/anual');
  });

  it('uses a saved offer only after it is stored from the admin editor', () => {
    const offers = resolveLandingOffers([
      plan({
        plan_key: LANDING_COPY_PLAN_KEYS.ganador,
        name: 'Oferta de la página de inicio',
        description: JSON.stringify(storedGanador),
        payment_link: 'https://pay.example/no-usar',
      }),
    ]);

    expect(offers.ganador).toMatchObject({
      name: 'Ganador editado',
      priceLabel: '$10 / mes',
      comparisonPrice: '$10 / mes',
      includes: ['Clase editada'],
      paymentLink: 'https://pay.example/editado',
    });
    expect(offers.plataforma.name).toBe('Plataforma');
  });

  it('ignores VIP plans when looking up the payment link', () => {
    const offers = resolveLandingOffers([
      plan({
        plan_key: 'vip',
        name: 'Programa VIP',
        payment_link: 'https://pay.example/vip',
      }),
    ]);

    expect(offers.plataforma.paymentLink).toBeNull();
    expect(offers.ganador.paymentLink).toBeNull();
  });
});
