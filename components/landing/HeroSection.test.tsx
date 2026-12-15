import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroSection } from '@/components/landing/HeroSection';

vi.mock('next/image', () => ({
  default: ({
    alt,
    src,
    className,
  }: {
    alt: string;
    src?: string;
    fill?: boolean;
    priority?: boolean;
    className?: string;
  }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={alt} src={src} className={className} data-testid="next-image" />;
  },
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('HeroSection auth CTAs', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
      configurable: true,
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
  });

  it('shows login for guests', () => {
    render(<HeroSection />);

    expect(screen.getByRole('link', { name: 'Quiero aprender acordeón' })).toHaveAttribute(
      'href',
      '#conseguir'
    );
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(screen.queryByRole('link', { name: 'Mi Panel' })).not.toBeInTheDocument();
  });

  it('replaces login with Mi Panel when authenticated', () => {
    render(
      <HeroSection
        isAuthenticated={true}
        role="student"
        isEnrolled={false}
        courseSlug="domina"
      />
    );

    expect(screen.getByRole('link', { name: 'Mi Panel' })).toHaveAttribute(
      'href',
      '/dashboard'
    );
    expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quiero aprender acordeón' })).toHaveAttribute(
      'href',
      '#conseguir'
    );
  });

  it('shows Continuar en el aula for enrolled students', () => {
    render(
      <HeroSection
        isAuthenticated={true}
        role="student"
        isEnrolled={true}
        courseSlug="domina-acordeon"
      />
    );

    expect(screen.getByRole('link', { name: 'Continuar en el aula' })).toHaveAttribute(
      'href',
      '/course/domina-acordeon'
    );
    expect(screen.getByRole('link', { name: 'Mi Panel' })).toBeInTheDocument();
  });

  it('shows Panel de control for masters', () => {
    render(<HeroSection isAuthenticated={true} role="master" />);

    expect(screen.getByRole('link', { name: 'Panel de control' })).toHaveAttribute(
      'href',
      '/admin/dashboard'
    );
  });
});

