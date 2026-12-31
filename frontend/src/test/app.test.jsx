import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LandingPage from '../pages/LandingPage';
import AuthPage from '../pages/AuthPage';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import ThemeSwitcher from '../components/ThemeSwitcher';
import InteractiveDemoPreview from '../components/InteractiveDemoPreview';
import DemoWalkthroughPlayer from '../components/DemoWalkthroughPlayer';
import DeveloperSidebar from '../components/DeveloperSidebar';
import ProjectAIChat from '../components/ProjectAIChat';
import { AboutToolSection } from '../components/WorkspaceSections';
import UnifiedDashboard from '../pages/UnifiedDashboard';
import ProjectWorkspace from '../pages/ProjectWorkspace';
import { api } from '../services/api';

describe('DevBrief Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders LandingPage with updated workflow titles, Contact Us form, and footer', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/How the Three-Screen Workflow Works/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Requirements & AI Analysis/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Recommendations & Documentation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Demo & Create Website/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /Login/i })).toHaveAttribute('href', '/login');
    expect(screen.queryByText(/Sign In to Workspace/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/unclear client ideas/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Contact Us/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send Message/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Privacy Policy/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Terms & Conditions/i })).toBeInTheDocument();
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

  it('renders DemoWalkthroughPlayer with single demo video, controls, and Create Website button', () => {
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
    expect(screen.getByRole('heading', { name: /Demo Video Preview/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate Demo Video/i })).toBeInTheDocument();
    expect(screen.getByText(/Built-in HD Video Renderer Ready/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Play demo$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Replay demo$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Demo video progress bar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Full screen/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Desktop/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tablet/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Mobile/i })).toBeInTheDocument();
    expect(screen.queryByText(/Like Demo/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Request Changes/i }));
    expect(onChanges).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /^Create Website$/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it('renders AuthPage clean Sign In, Register (no role picker), and forgot password views', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthProvider>
          <AuthPage mode="login" />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /^Sign In$/i })).toBeInTheDocument();
    expect(screen.getByText(/Sign in to access your DevBrief workspace\./i)).toBeInTheDocument();
    expect(screen.queryByText(/Developer Sign In/i)).not.toBeInTheDocument();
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
    expect(screen.getByText(/Create your account/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Workspace/i)).toBeInTheDocument();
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

    const input = screen.getByPlaceholderText(/Type or speak to add\/edit\/review requirements/i);
    expect(screen.getByRole('button', { name: /Record voice message/i })).toBeInTheDocument();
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

  it('DeveloperSidebar renders Projects, Recents, AccountMenu popup, Help submenu, Escape close, and Log out', () => {
    const onSelect = vi.fn();
    const onLogout = vi.fn();
    render(
      <MemoryRouter>
        <DeveloperSidebar
          active="dashboard"
          onSelect={onSelect}
          onLogout={onLogout}
          collapsed={false}
          onToggleCollapse={() => {}}
          mobileOpen={false}
          onCloseMobile={() => {}}
          user={{ name: 'Nandini Kumari', email: 'n@example.com', plan: 'Free' }}
          projects={[]}
        />
      </MemoryRouter>
    );
    [
      'Dashboard',
      'Build Website',
      'My Websites',
      'Recent Projects',
      'History',
      'Library',
      'Tools & Connectors',
      'About the Tool',
      'Help & Support',
    ].forEach((label) => {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    });
    expect(screen.getByText('No projects')).toBeInTheDocument();
    expect(screen.getByText('NK')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Upgrade$/i })).toBeInTheDocument();
    expect(screen.queryByText(/Developer Account/i)).not.toBeInTheDocument();

    // Open popup
    fireEvent.click(screen.getByRole('button', { name: /Open account menu for Nandini Kumari/i }));
    expect(screen.getByRole('menuitem', { name: /Upgrade plan/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Personalization/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Profile/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Settings/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /^Help$/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();

    // Expand Help submenu
    fireEvent.click(screen.getByRole('menuitem', { name: /^Help$/i }));
    expect(screen.getByRole('menuitem', { name: /Help center/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Report a problem/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Keyboard shortcuts/i })).toBeInTheDocument();

    // Escape closes popup
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: /User account menu/i })).not.toBeInTheDocument();

    // Outside click closes popup
    fireEvent.click(screen.getByRole('button', { name: /Open account menu for Nandini Kumari/i }));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu', { name: /User account menu/i })).not.toBeInTheDocument();

    // Reopen and log out
    fireEvent.click(screen.getByRole('button', { name: /Open account menu for Nandini Kumari/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Log out/i }));
    expect(onLogout).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'About the Tool' }));
    expect(onSelect).toHaveBeenCalledWith('about');
  });

  it('DeveloperSidebar lists real Projects and newest-first Recents with truncation and active highlight', () => {
    render(
      <MemoryRouter>
        <DeveloperSidebar
          active="dashboard"
          onSelect={() => {}}
          onLogout={() => {}}
          collapsed={false}
          onToggleCollapse={() => {}}
          mobileOpen={false}
          onCloseMobile={() => {}}
          user={{ name: 'Nandini Kumari', plan: 'Free' }}
          activeProjectId={2}
          projects={[
            { id: 1, title: 'Older Cafe Website', updated_at: '2026-12-01T10:00:00Z' },
            {
              id: 2,
              title: 'A Very Long Restaurant Ordering & Reservation Platform Title',
              updated_at: '2026-12-20T10:00:00Z',
            },
          ]}
        />
      </MemoryRouter>
    );
    expect(screen.queryByText('No projects')).not.toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /A Very Long Restaurant/i });
    expect(links.length).toBeGreaterThanOrEqual(2);
    expect(links[0].className).toContain('truncate');
    expect(links[0].className).toContain('font-semibold');
  });

  it('AboutToolSection explains DevBrief without project settings controls', () => {
    render(<AboutToolSection />);
    expect(screen.getByText(/What is DevBrief\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Purpose of the Tool/i)).toBeInTheDocument();
    expect(screen.getByText(/How to Create Websites Using AI/i)).toBeInTheDocument();
    expect(screen.getByText(/Key Features & Functionalities/i)).toBeInTheDocument();
    expect(screen.getByText(/Uploading Reference Images & Generating Requirements/i)).toBeInTheDocument();
    expect(screen.queryByText(/Delete Account/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Change Password/i)).not.toBeInTheDocument();
  });

  it('UnifiedDashboard renders personalized greeting and falls back to Welcome, User!', async () => {
    vi.spyOn(api, 'listProjects').mockResolvedValue([]);
    vi.spyOn(api, 'workspaceOverview').mockResolvedValue(null);
    vi.spyOn(api, 'profile').mockResolvedValue({ id: 1, name: 'Nandini Kumari', email: 'n@example.com', role: 'developer' });
    localStorage.setItem('devbrief_jwt_token', 'fake-token');

    const { unmount } = render(
      <MemoryRouter>
        <AuthProvider>
          <UnifiedDashboard />
        </AuthProvider>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Welcome, Nandini!/i);
    });
    expect(screen.queryByText(/Welcome back, Developer/i)).not.toBeInTheDocument();
    unmount();

    vi.spyOn(api, 'profile').mockResolvedValue({ id: 2, name: '', email: 'u@example.com', role: 'developer' });
    localStorage.setItem('devbrief_jwt_token', 'fake-token-2');
    render(
      <MemoryRouter>
        <AuthProvider>
          <UnifiedDashboard />
        </AuthProvider>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Welcome, User!/i);
    });
  });

  it('UnifiedDashboard Build Website page renders drag-and-drop upload and action buttons', async () => {
    vi.spyOn(api, 'listProjects').mockResolvedValue([]);
    vi.spyOn(api, 'workspaceOverview').mockResolvedValue(null);
    vi.spyOn(api, 'profile').mockResolvedValue({ id: 1, name: 'Nandini', email: 'n@example.com', role: 'developer' });
    localStorage.setItem('devbrief_jwt_token', 'fake-token');

    render(
      <MemoryRouter>
        <AuthProvider>
          <UnifiedDashboard />
        </AuthProvider>
      </MemoryRouter>
    );

    const buildNav = await screen.findAllByRole('button', { name: /Build Website/i });
    fireEvent.click(buildNav[0]);

    expect(screen.getByRole('heading', { level: 1, name: /Build Website/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Project Title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Description/i)).toBeInTheDocument();
    expect(screen.getByText(/Drag & drop reference images here/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Cancel$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create & Analyze/i })).toBeInTheDocument();
  });

  it('ProjectWorkspace Screen 1 replaces Conflicting with simple Clarification Questions and quick options', async () => {
    vi.spyOn(api, 'getProject').mockResolvedValue({
      id: 7,
      title: 'Bloom Cafe',
      category: 'Restaurant Website',
      original_description: 'A cozy cafe website showing our menu and location.',
      status: 'analyzed',
      requirements_confirmed: false,
      current_brief_version: 0,
      is_approved: false,
      revisions: [],
    });
    vi.spyOn(api, 'getAnalysis').mockResolvedValue({
      intent: 'Showcase menu and location.',
      summary: 'Simple cafe site.',
      confirmed: [{ id: 1, description: 'Show cafe menu', requirement_type: 'Functional', status: 'confirmed' }],
      missing: [{ id: 2, description: 'Opening hours', requirement_type: 'Content', status: 'missing' }],
      unclear: [],
      conflicting: [],
    });
    vi.spyOn(api, 'getQuestions').mockResolvedValue([
      { id: 10, question_key: 'online_payment', question_text: 'Do you want customers to pay online?', status: 'open', answer_text: null },
    ]);
    vi.spyOn(api, 'getFeatures').mockResolvedValue([]);
    vi.spyOn(api, 'getBrief').mockRejectedValue(new Error('not found'));
    vi.spyOn(api, 'getDemo').mockRejectedValue(new Error('not found'));
    vi.spyOn(api, 'getSyncStatus').mockResolvedValue({ affected_features: false, outdated_docs: false, outdated_demo: false });
    vi.spyOn(api, 'listProjectImages').mockResolvedValue([]);
    const saveSpy = vi.spyOn(api, 'submitAnswers').mockResolvedValue({});

    render(
      <MemoryRouter initialEntries={['/projects/7']}>
        <Routes>
          <Route path="/projects/:id" element={<ProjectWorkspace />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: /Clarification Questions/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Conflicting/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Do you want customers to pay online\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Yes, online payments/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save Answers/i }));

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith('7', [{ question_id: 10, answer_text: 'Yes, online payments' }]);
    });
  });

  it('ProjectWorkspace Screen 2 renders Recommendations & Docs without chatbox and shows Demo/Website buttons', async () => {
    vi.spyOn(api, 'getProject').mockResolvedValue({
      id: 7,
      title: 'Bloom Cafe',
      category: 'Restaurant Website',
      original_description: 'A cozy cafe website showing our menu and location.',
      status: 'requirements_confirmed',
      requirements_confirmed: true,
      current_brief_version: 1,
      is_approved: false,
      revisions: [],
    });
    vi.spyOn(api, 'getAnalysis').mockResolvedValue({
      intent: 'Showcase menu and location.',
      summary: 'Simple cafe site.',
      confirmed: [],
      missing: [{ id: 2, description: 'Add online table reservation form', requirement_type: 'Functional', status: 'missing' }],
      unclear: [],
      conflicting: [],
    });
    vi.spyOn(api, 'getQuestions').mockResolvedValue([]);
    vi.spyOn(api, 'getFeatures').mockResolvedValue([
      { id: 1, name: 'Digital Menu', description: 'Browse dishes by category.', reason: 'Helps guests decide faster.', priority: 'high' },
    ]);
    vi.spyOn(api, 'getBrief').mockResolvedValue({
      title: 'Bloom Cafe',
      overview: 'Cafe website overview.',
      problem_statement: 'Guests need easy menu access.',
      objectives: ['Show menu'],
      functional_requirements: ['Menu page'],
      non_functional_requirements: ['Fast loading'],
      user_roles: ['Guest'],
      website_pages: ['Home', 'Menu'],
      ui_ux_requirements: ['Warm ivory palette'],
      technical_requirements: ['React'],
      scope: {},
      version_number: 1,
      is_finalized: false,
    });
    vi.spyOn(api, 'getDemo').mockRejectedValue(new Error('not found'));
    vi.spyOn(api, 'getSyncStatus').mockResolvedValue({ features_affected: false, brief_outdated: false, demo_outdated: false });
    vi.spyOn(api, 'listProjectImages').mockResolvedValue([]);
    vi.spyOn(api, 'workspaceConnectors').mockResolvedValue([
      { id: 'gemini', name: 'Gemini AI', description: 'AI analysis', status: 'connected', detail: 'Active' },
      { id: 'github', name: 'GitHub', description: 'Repo sync', status: 'not_configured', detail: 'Add OAuth' },
    ]);

    render(
      <MemoryRouter initialEntries={['/projects/7']}>
        <Routes>
          <Route path="/projects/:id" element={<ProjectWorkspace />} />
        </Routes>
      </MemoryRouter>
    );

    const screen2Tab = await screen.findByRole('button', { name: /2\. Recommendations & Documentation/i });
    fireEvent.click(screen2Tab);

    expect(screen.getByRole('heading', { name: /^Recommendations$/i })).toBeInTheDocument();
    expect(screen.getByText(/Digital Menu/i)).toBeInTheDocument();
    expect(screen.getByText(/UI\/UX Improvements/i)).toBeInTheDocument();
    expect(screen.getByText(/Performance Improvements/i)).toBeInTheDocument();
    expect(screen.getByText(/Security Recommendations/i)).toBeInTheDocument();
    expect(screen.getByText(/Accessibility Improvements/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Live Project Documentation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Reference Files/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Integrations/i })).toBeInTheDocument();
    expect(screen.getByText(/^Connected$/i)).toBeInTheDocument();
    expect(screen.getByText(/^Disconnected$/i)).toBeInTheDocument();
    expect(screen.queryByText(/AI Documentation Chatbox/i)).not.toBeInTheDocument();

    // Edit Document mode with Save Changes & Cancel
    fireEvent.click(screen.getByRole('button', { name: /Edit Document/i }));
    expect(screen.getByRole('button', { name: /Save Changes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Cancel$/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.getByRole('button', { name: /Edit Document/i })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /^Demo Video$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Website$/i })).not.toBeInTheDocument();
  });

  it('ThemeSwitcher updates document theme and persists selection to localStorage', () => {
    render(
      <ThemeProvider>
        <ThemeSwitcher />
      </ThemeProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Change theme/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Ocean Blue/i }));
    expect(document.documentElement.dataset.theme).toBe('ocean');
    expect(localStorage.getItem('devbrief_theme')).toBe('ocean');

    fireEvent.click(screen.getByRole('button', { name: /Change theme/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Midnight/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('devbrief_theme')).toBe('dark');

    // Reset back to default sage theme
    document.documentElement.dataset.theme = 'sage';
  });
});
