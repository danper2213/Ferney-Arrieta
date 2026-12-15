import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlanPurchaseButton } from '@/components/landing/PlanPurchaseButton';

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

vi.mock('@/components/landing/PaymentModal', () => ({
  PaymentModal: ({
    trigger,
    userEmail,
  }: {
    trigger: React.ReactNode;
    userEmail: string | null;
  }) => (
    <div data-testid="payment-modal" data-user-email={userEmail ?? ''}>
      {trigger}
    </div>
  ),
}));

describe('PlanPurchaseButton auth / enrollment cases', () => {
  it('sends enrolled users to the classroom instead of payment', () => {
    render(
      <PlanPurchaseButton
        offerName="Plan Ganador"
        paymentLink="https://pay.example/ganador"
        whatsappUrl="https://wa.me/123"
        userEmail="student@example.com"
        whatsappNumber="123"
        isEnrolled
        courseSlug="domina-acordeon"
      >
        Comprar
      </PlanPurchaseButton>
    );

    expect(screen.getByRole('link', { name: 'Ir al Aula' })).toHaveAttribute(
      'href',
      '/course/domina-acordeon'
    );
    expect(screen.queryByTestId('payment-modal')).not.toBeInTheDocument();
  });

  it('opens payment for authenticated non-enrolled users', () => {
    render(
      <PlanPurchaseButton
        offerName="Plan Plataforma"
        paymentLink="https://pay.example/plataforma"
        whatsappUrl="https://wa.me/123"
        userEmail="student@example.com"
        whatsappNumber="123"
        isEnrolled={false}
        courseSlug="domina-acordeon"
      >
        Quiero este plan
      </PlanPurchaseButton>
    );

    expect(screen.getByTestId('payment-modal')).toHaveAttribute(
      'data-user-email',
      'student@example.com'
    );
    expect(screen.getByRole('button', { name: 'Quiero este plan' })).toBeInTheDocument();
  });

  it('falls back to WhatsApp when there is no payment link', () => {
    render(
      <PlanPurchaseButton
        offerName="Plan Plataforma"
        paymentLink={null}
        whatsappUrl="https://wa.me/123"
        userEmail={null}
        whatsappNumber="123"
        isEnrolled={false}
        courseSlug={null}
      >
        Hablar por WhatsApp
      </PlanPurchaseButton>
    );

    expect(screen.getByRole('link', { name: /Hablar por WhatsApp/i })).toHaveAttribute(
      'href',
      'https://wa.me/123'
    );
  });
});
