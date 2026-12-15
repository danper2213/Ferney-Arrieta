import { describe, expect, it } from 'vitest';
import {
  getFooterAuthCta,
  getHeroPrimaryCta,
  getHeroSecondaryCta,
  getPanelHref,
  getPanelLabel,
  shouldShowGuestAuthLinks,
} from '@/lib/landing-auth-ctas';

describe('getPanelHref / getPanelLabel', () => {
  it('routes students to the student dashboard', () => {
    expect(getPanelHref('student')).toBe('/dashboard');
    expect(getPanelLabel('student')).toBe('Mi Panel');
  });

  it('routes masters to the admin dashboard', () => {
    expect(getPanelHref('master')).toBe('/admin/dashboard');
    expect(getPanelLabel('master')).toBe('Panel de control');
  });

  it('defaults unknown or missing roles to the student panel', () => {
    expect(getPanelHref(null)).toBe('/dashboard');
    expect(getPanelHref(undefined)).toBe('/dashboard');
    expect(getPanelHref('')).toBe('/dashboard');
    expect(getPanelLabel(null)).toBe('Mi Panel');
  });
});

describe('getHeroSecondaryCta', () => {
  it('shows login for guests', () => {
    expect(getHeroSecondaryCta({ isAuthenticated: false })).toEqual({
      href: '/login',
      label: 'Iniciar sesión',
    });
  });

  it('shows Mi Panel for authenticated students', () => {
    expect(
      getHeroSecondaryCta({ isAuthenticated: true, role: 'student' })
    ).toEqual({
      href: '/dashboard',
      label: 'Mi Panel',
    });
  });

  it('shows Panel de control for authenticated masters', () => {
    expect(
      getHeroSecondaryCta({ isAuthenticated: true, role: 'master' })
    ).toEqual({
      href: '/admin/dashboard',
      label: 'Panel de control',
    });
  });

  it('never keeps login as the secondary CTA once authenticated', () => {
    const cta = getHeroSecondaryCta({
      isAuthenticated: true,
      role: 'student',
      isEnrolled: false,
    });
    expect(cta.href).not.toBe('/login');
    expect(cta.label).not.toMatch(/iniciar sesión/i);
  });
});

describe('getHeroPrimaryCta', () => {
  it('keeps the marketing CTA for guests', () => {
    expect(getHeroPrimaryCta({ isAuthenticated: false })).toEqual({
      href: '#conseguir',
      label: 'Quiero aprender acordeón',
    });
  });

  it('keeps the marketing CTA for authenticated users without enrollment', () => {
    expect(
      getHeroPrimaryCta({
        isAuthenticated: true,
        role: 'student',
        isEnrolled: false,
        courseSlug: 'domina-acordeon',
      })
    ).toEqual({
      href: '#conseguir',
      label: 'Quiero aprender acordeón',
    });
  });

  it('sends enrolled users to the classroom', () => {
    expect(
      getHeroPrimaryCta({
        isAuthenticated: true,
        role: 'student',
        isEnrolled: true,
        courseSlug: 'domina-acordeon',
      })
    ).toEqual({
      href: '/course/domina-acordeon',
      label: 'Continuar en el aula',
    });
  });

  it('falls back to marketing CTA when enrolled but courseSlug is missing', () => {
    expect(
      getHeroPrimaryCta({
        isAuthenticated: true,
        isEnrolled: true,
        courseSlug: null,
      })
    ).toEqual({
      href: '#conseguir',
      label: 'Quiero aprender acordeón',
    });
  });

  it('ignores whitespace-only course slugs', () => {
    expect(
      getHeroPrimaryCta({
        isAuthenticated: true,
        isEnrolled: true,
        courseSlug: '   ',
      })
    ).toEqual({
      href: '#conseguir',
      label: 'Quiero aprender acordeón',
    });
  });
});

describe('getFooterAuthCta', () => {
  it('mirrors hero secondary CTA semantics for guests and students', () => {
    expect(getFooterAuthCta({ isAuthenticated: false })).toEqual({
      href: '/login',
      label: 'Iniciar sesión',
    });
    expect(getFooterAuthCta({ isAuthenticated: true, role: 'student' })).toEqual({
      href: '/dashboard',
      label: 'Mi Panel',
    });
  });

  it('uses admin panel copy for masters', () => {
    expect(getFooterAuthCta({ isAuthenticated: true, role: 'master' })).toEqual({
      href: '/admin/dashboard',
      label: 'Panel de control',
    });
  });
});

describe('shouldShowGuestAuthLinks', () => {
  it('shows login/register only for guests', () => {
    expect(shouldShowGuestAuthLinks(false)).toBe(true);
    expect(shouldShowGuestAuthLinks(true)).toBe(false);
  });
});
