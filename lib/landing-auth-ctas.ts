/**
 * Auth-aware CTA helpers for the public landing experience.
 * Keeps header, hero, and footer labels/hrefs consistent.
 */

export type LandingAuthRole = 'student' | 'master' | string | null | undefined;

export type LandingAuthState = {
  isAuthenticated: boolean;
  role?: LandingAuthRole;
  isEnrolled?: boolean;
  courseSlug?: string | null;
};

export type LandingCta = {
  href: string;
  label: string;
};

export function getPanelHref(role?: LandingAuthRole): string {
  return role === 'master' ? '/admin/dashboard' : '/dashboard';
}

export function getPanelLabel(role?: LandingAuthRole): string {
  return role === 'master' ? 'Panel de control' : 'Mi Panel';
}

/** Secondary hero CTA: login for guests, panel for signed-in users. */
export function getHeroSecondaryCta(state: LandingAuthState): LandingCta {
  if (state.isAuthenticated) {
    return {
      href: getPanelHref(state.role),
      label: getPanelLabel(state.role),
    };
  }

  return {
    href: '/login',
    label: 'Iniciar sesión',
  };
}

/** Primary hero CTA: classroom when enrolled, otherwise plans anchor. */
export function getHeroPrimaryCta(state: LandingAuthState): LandingCta {
  const slug = state.courseSlug?.trim();
  if (state.isAuthenticated && state.isEnrolled && slug) {
    return {
      href: `/course/${slug}`,
      label: 'Continuar en el aula',
    };
  }

  return {
    href: '#conseguir',
    label: 'Quiero aprender acordeón',
  };
}

/** Footer / chrome secondary CTA next to the main marketing button. */
export function getFooterAuthCta(state: LandingAuthState): LandingCta {
  if (state.isAuthenticated) {
    return {
      href: getPanelHref(state.role),
      label: getPanelLabel(state.role),
    };
  }

  return {
    href: '/login',
    label: 'Iniciar sesión',
  };
}

/** Whether guest-only auth links (login/register) should appear. */
export function shouldShowGuestAuthLinks(isAuthenticated: boolean): boolean {
  return !isAuthenticated;
}
