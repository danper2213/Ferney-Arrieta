import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SiteFooter } from '@/components/landing/SiteFooter';

vi.mock('next/image', () => ({
  default: ({ alt }: { alt: string }) => {
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    return <img alt={alt} />;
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

describe('SiteFooter auth links', () => {
  it('shows login and register for guests', () => {
    render(<SiteFooter user={null} />);

    expect(screen.getAllByRole('link', { name: 'Iniciar sesión' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Registrarse' })).toHaveAttribute(
      'href',
      '/register'
    );
    expect(screen.queryByRole('link', { name: 'Mi Panel' })).not.toBeInTheDocument();
  });

  it('hides guest auth links and shows Mi Panel when authenticated', () => {
    render(
      <SiteFooter user={{ email: 'daniel@example.com', role: 'student' }} />
    );

    expect(screen.queryAllByRole('link', { name: 'Iniciar sesión' })).toHaveLength(0);
    expect(screen.queryAllByRole('link', { name: 'Registrarse' })).toHaveLength(0);
    const panelLinks = screen.getAllByRole('link', { name: 'Mi Panel' });
    expect(panelLinks.length).toBeGreaterThan(0);
    expect(panelLinks[0]).toHaveAttribute('href', '/dashboard');
  });

  it('links masters to the admin panel', () => {
    render(<SiteFooter user={{ email: 'admin@example.com', role: 'master' }} />);

    expect(screen.getAllByRole('link', { name: 'Panel de control' })[0]).toHaveAttribute(
      'href',
      '/admin/dashboard'
    );
  });
});
