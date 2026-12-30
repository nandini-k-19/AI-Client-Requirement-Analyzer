import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import LandingPage from '../pages/LandingPage';
import AuthPage from '../pages/AuthPage';
import { AuthProvider } from '../context/AuthContext';
import InteractiveDemoPreview from '../components/InteractiveDemoPreview';

describe('DevBrief Frontend', () => {
  it('renders LandingPage with three-screen workflow and auth links', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/How the Three-Screen Workflow Works/i)).toBeInTheDocument();
    expect(screen.getByText(/Requirements & AI Analysis/i)).toBeInTheDocument();
    expect(screen.getByText(/Smart Feature Recommendations/i)).toBeInTheDocument();
    expect(screen.getByText(/Brief, PDF & Demo Approval/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /Login/i })).toHaveAttribute('href', '/login');
  });

  it('renders InteractiveDemoPreview and submits a test table reservation', () => {
    const sampleDemo = {
      title: 'Spice Garden Restaurant',
      category: 'Restaurant Website',
      tagline: 'Fresh local cuisine and easy online reservations.',
      hero_cta: 'Book a Table',
      nav_items: ['Home', 'Menu', 'Reservations', 'Contact'],
      sections: [
        {
          id: 'menu',
          title: 'Signature Menu',
          kind: 'cards',
          items: [{ title: 'Starters', description: 'Seasonal dishes' }],
        },
        {
          id: 'reservations',
          title: 'Table Reservation',
          kind: 'reservation_form',
          items: [],
        },
        {
          id: 'contact',
          title: 'Visit & Contact',
          kind: 'contact',
          items: [{ label: 'Hours', value: '11 AM - 11 PM' }],
        },
      ],
    };

    render(<InteractiveDemoPreview demo={sampleDemo} />);
    expect(screen.getByText('Signature Menu')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Guest Name'), {
      target: { value: 'Asha Rao' },
    });
    const dateInput = document.querySelector('input[type="date"]');
    fireEvent.change(dateInput, { target: { value: '2026-12-31' } });
    fireEvent.click(screen.getByRole('button', { name: /Test Table Reservation/i }));

    expect(screen.getByText(/Demo Booking Confirmed/i)).toBeInTheDocument();
    expect(screen.getByText(/Asha Rao/i)).toBeInTheDocument();
  });

  it('renders AuthPage login, register, and forgot password views cleanly', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage mode="login" />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Forgot password\?/i })).toHaveAttribute(
      'href',
      '/forgot-password'
    );

    rerender(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage mode="register" />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Create your account/i)).toBeInTheDocument();
    expect(screen.getByText('Client')).toBeInTheDocument();
    expect(screen.getByText('Developer')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage mode="forgot" />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Forgot your password\?/i)).toBeInTheDocument();
  });
});
