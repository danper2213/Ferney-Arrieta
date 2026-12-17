import { describe, expect, it } from 'vitest';
import type { CoursePlan } from '@/lib/course-plans';
import { findLandingPlan, resolveLandingOffers } from '@/lib/landing-offers';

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

describe('resolveLandingOffers', () => {
  it('uses the built-in copy when no plans exist', () => {
    const offers = resolveLandingOffers([]);

    expect(offers.ganador.name).toBe('Programa Ganador');
    expect(offers.ganador.priceLabel).toBe('$300.000 / mes');
    expect(offers.ganador.paymentLink).toBeNull();
    expect(offers.plataforma.name).toBe('Plataforma');
    expect(offers.plataforma.cta).toBe('Quiero la Plataforma');
  });

  it('overlays the stored fields of the two landing programs', () => {
    const offers = resolveLandingOffers([
      plan({
        plan_key: 'ganador',
        name: 'Ganador Plus',
        tagline: 'Con clases en vivo',
        description: 'Para quien quiere acompañamiento.',
        features: ['Clases en vivo'],
        price_label: '$300.000 / mes',
        payment_link: 'https://pay.example/ganador',
        cta_label: 'Quiero empezar',
      }),
      plan({
        id: 'plan-2',
        plan_key: 'anual',
        name: 'Acceso anual',
        tagline: 'A tu ritmo',
        description: 'Para estudiar solo.',
        features: ['12 meses'],
        price_label: '$500.000 / año',
        payment_link: 'https://pay.example/anual',
        cta_label: 'Quiero el acceso',
      }),
    ]);

    expect(offers.ganador).toMatchObject({
      name: 'Ganador Plus',
      tagline: 'Con clases en vivo',
      priceLabel: '$300.000 / mes',
      comparisonPrice: '$300.000 / mes',
      paymentLink: 'https://pay.example/ganador',
      includes: ['Clases en vivo'],
      ideal: 'Para quien quiere acompañamiento.',
      cta: 'Quiero empezar',
    });
    expect(offers.plataforma.name).toBe('Acceso anual');
    expect(offers.plataforma.paymentLink).toBe('https://pay.example/anual');
  });

  it('ignores inactive plans and VIP plans', () => {
    const offers = resolveLandingOffers([
      plan({
        plan_key: 'vip',
        name: 'Programa VIP',
        price_label: '$9',
        is_active: true,
      }),
      plan({
        id: 'plan-off',
        plan_key: 'plataforma',
        name: 'Oculta',
        price_label: '$1',
        is_active: false,
      }),
    ]);

    expect(offers.plataforma.name).toBe('Plataforma');
    expect(offers.plataforma.priceLabel).toBe('$500.000 / año');
    expect(findLandingPlan([plan({ plan_key: 'vip', name: 'Programa VIP' })], 'plataforma')).toBeUndefined();
  });
});
