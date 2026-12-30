import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LandingPage from '../pages/LandingPage';
import AuthPage from '../pages/AuthPage';
import { AuthProvider } from '../context/AuthContext';
import InteractiveDemoPreview from '../components/InteractiveDemoPreview';
import DemoWalkthroughPlayer from '../components/DemoWalkthroughPlayer';
import DeveloperSidebar from '../components/DeveloperSidebar';
import ProjectAIChat from '../components/ProjectAIChat';
import { api } from '../services/api';

describe('DevBrief Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders LandingPage with workflow, no Sign In to Workspace, no Contact Us, and no client wording', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/How the Three-Screen Workflow Works/i)).toBeInTheDocument();
    expect(screen.getByText(/Requirements & AI Analysis/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Chatbox & Editable Documentation/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Demo Walkthrough & Website Creation/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /Login/i })).toHaveAttribute('href', '/login');
    expect(screen.queryByText(/Sign In to Workspace/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/unclear client ideas/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Contact Us/i)).not.toBeInTheDocument();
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

  it('renders DemoWalkthroughPlayer with three distinct previews, fallback badge, and actions', () => {
    const onApprove = vi.fn();
    const onChanges = vi.fn();
    const onRegen = vi.fn();
    render(
      <DemoWalkthroughPlayer
        demo={{ title: 'Spice Garden', brief_version: 2, tagline: 'Modern dining site', nav_items: ['Home', 'Menu'], accepted_features: ['Menu'], sections: [] }}
        brief={{ title: 'Spice Garden', overview: 'Restaurant website', objectives: ['Showcase menu'], functional_requirements: ['Menu'], website_pages: ['Home', 'Menu'], user_roles: ['Guest'], technical_requirements: ['React'] }}
        busy=""
        isApproved={false}
        videoConfigured={false}
        onRegenerate={onRegen}
        onApproveAndCreate={onApprove}
        onRequestChanges={onChanges}
      />
    );
    expect(screen.getByText(/Homepage & Landing Page/i)).toBeInTheDocument();
    expect(screen.getByText(/Features & User Experience/i)).toBeInTheDocument();
    expect(screen.getByText(/Complete Responsive Website/i)).toBeInTheDocument();
    expect(screen.getByText(/Interactive Preview Fallback/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Play preview 1$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Replay preview 3$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Desktop/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tablet/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Mobile/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Request Changes/i }));
    expect(onChanges).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Like Demo & Create Website/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it('renders AuthPage developer-only login, register (no role picker), and forgot password views cleanly', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage mode="login" />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Developer Sign In/i)).toBeInTheDocument();
    expect(screen.getByText(/Contact Us/i)).toBeInTheDocument();
    expect(screen.getByText(/1234567889/)).toBeInTheDocument();
    expect(screen.getByText(/devbrief@gmail\.com/i)).toBeInTheDocument();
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
    expect(screen.getByText(/Create your developer account/i)).toBeInTheDocument();
    expect(screen.getByText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByText(/Confirm Password/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Client/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Account Role/i)).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage mode="forgot" />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Forgot your password\?/i)).toBeInTheDocument();
  });

  it('ProjectAIChat persists history and requires explicit Apply or Dismiss for actions', async () => {
    const spyChat = vi.spyOn(api, 'projectChat').mockResolvedValue({
      reply: 'I recommend adding a Loyalty Points feature.',
      proposed_actions: [
        {
          action_type: 'add_feature',
          label: 'Add Loyalty Points feature',
          target_id: null,
          payload: { name: 'Loyalty Points', description: 'Reward repeat customers.', priority: 'medium' },
        },
        {
          action_type: 'delete_feature',
          label: 'Remove unused widget',
          target_id: 99,
          payload: {},
        },
      ],
    });
    const onApply = vi.fn().mockResolvedValue(undefined);

    render(
      <ProjectAIChat
        projectId={42}
        screen="screen2"
        isOpen={true}
        onClose={() => {}}
        onApplyAction={onApply}
      />
    );

    const input = screen.getByPlaceholderText(/Ask AI to add\/edit\/review anything/i);
    fireEvent.change(input, { target: { value: 'Suggest a loyalty feature' } });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(screen.getByText(/I recommend adding a Loyalty Points feature/i)).toBeInTheDocument();
    });
    expect(spyChat).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();

    const saved = JSON.parse(localStorage.getItem('devbrief_chat_42') || '[]');
    expect(saved.length).toBe(2);

    const applyButtons = screen.getAllByRole('button', { name: /^Apply$/i });
    fireEvent.click(applyButtons[0]);
    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/^Applied$/i)).toBeInTheDocument();

    const remainingDismiss = screen.getByRole('button', { name: /^Dismiss$/i });
    fireEvent.click(remainingDismiss);
    expect(await screen.findByText(/^Dismissed$/i)).toBeInTheDocument();
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('DeveloperSidebar renders all 10 navigation items and fires handlers', () => {
    const onSelect = vi.fn();
    const onLogout = vi.fn();
    render(
      <DeveloperSidebar
        active="dashboard"
        onSelect={onSelect}
        onLogout={onLogout}
        collapsed={false}
        onToggleCollapse={() => {}}
        mobileOpen={false}
        onCloseMobile={() => {}}
        userName="Asha Dev"
      />
    );
    [
      'Dashboard',
      'Build Website',
      'My Websites',
      'Recent Projects',
      'History',
      'Library',
      'Tools & Connectors',
      'Settings',
      'Help & Support',
      'Logout',
    ].forEach((label) => {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Library' }));
    expect(onSelect).toHaveBeenCalledWith('library');
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
