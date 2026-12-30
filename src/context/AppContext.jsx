import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { SAMPLE_PROJECTS } from '../data/sampleProjects';
import {
  loadProjects,
  saveProjects,
  loadActiveProjectId,
  saveActiveProjectId,
  loadAuthState,
  saveAuthState,
  clearAuthState,
  loadTheme,
  saveTheme,
  loadProfile,
  saveProfile,
  loadNotifications,
  saveNotifications,
  resetAllStorage,
} from '../utils/storage';
import {
  DEFAULT_DEVELOPER_PROFILE,
  DEFAULT_NOTIFICATIONS,
} from '../utils/constants';
import { generateFeatureRecommendations } from '../utils/analysisSimulator';
import {
  generateDocumentation,
  refreshDocumentationWithFeatures,
} from '../utils/documentationGenerator';

const AppContext = createContext(null);

function makeHistoryEntry(action, detail, type = 'general') {
  return {
    id: `hist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString(),
    action,
    detail,
    type,
  };
}

export function AppProvider({ children }) {
  const [projects, setProjects] = useState(() => loadProjects(SAMPLE_PROJECTS));
  const [activeProjectId, setActiveProjectIdState] = useState(() => {
    const saved = loadActiveProjectId();
    const list = loadProjects(SAMPLE_PROJECTS);
    if (saved && list.some((p) => p.id === saved)) return saved;
    return list[0]?.id || null;
  });
  const [auth, setAuth] = useState(() => loadAuthState());
  const [theme, setThemeState] = useState(() => loadTheme());
  const [profile, setProfileState] = useState(() => loadProfile(DEFAULT_DEVELOPER_PROFILE));
  const [notifications, setNotificationsState] = useState(() => loadNotifications(DEFAULT_NOTIFICATIONS));
  const [toasts, setToasts] = useState([]);

  // Persist projects
  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  // Persist active project id
  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  // Apply light/dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode) => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches ? 'dark' : 'light');
      const listener = (e) => apply(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
    apply(theme);
    saveTheme(theme);
  }, [theme]);

  const setTheme = useCallback((mode) => {
    setThemeState(mode);
    saveTheme(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      return next;
    });
  }, []);

  const pushToast = useCallback((message, type = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auth actions (frontend-only simulation for developers)
  const login = useCallback((email, rememberMe = true) => {
    const nextAuth = {
      isAuthenticated: true,
      email: email || DEFAULT_DEVELOPER_PROFILE.email,
      rememberMe,
      loggedInAt: new Date().toISOString(),
    };
    setAuth(nextAuth);
    saveAuthState(nextAuth);
    setProfileState((prev) => {
      const updated = { ...prev, email: email || prev.email };
      saveProfile(updated);
      return updated;
    });
    pushToast('Signed in to DevBrief developer workspace.', 'success');
  }, [pushToast]);

  const logout = useCallback(() => {
    clearAuthState();
    setAuth({ isAuthenticated: false, email: '', rememberMe: true, loggedInAt: null });
    pushToast('Signed out securely.', 'info');
  }, [pushToast]);

  const updateProfile = useCallback((patch) => {
    setProfileState((prev) => {
      const next = { ...prev, ...patch };
      saveProfile(next);
      return next;
    });
    pushToast('Developer profile saved.', 'success');
  }, [pushToast]);

  const updateNotifications = useCallback((patch) => {
    setNotificationsState((prev) => {
      const next = { ...prev, ...patch };
      saveNotifications(next);
      return next;
    });
  }, []);

  const setActiveProjectId = useCallback((id) => {
    setActiveProjectIdState(id);
  }, []);

  const getProjectById = useCallback(
    (id) => projects.find((p) => p.id === id) || null,
    [projects]
  );

  const activeProject = useMemo(() => {
    if (!activeProjectId) return projects[0] || null;
    return projects.find((p) => p.id === activeProjectId) || projects[0] || null;
  }, [projects, activeProjectId]);

  const createProject = useCallback((payload) => {
    const id = `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const newProject = {
      id,
      name: payload.name.trim(),
      clientReference: payload.clientReference?.trim() || 'Internal Client Reference',
      category: payload.category,
      description: payload.description?.trim() || '',
      originalMessage: payload.originalMessage.trim(),
      uploadedFile: payload.uploadedFile || null,
      status: 'Under Analysis',
      demoStatus: 'Draft',
      demoReviewStatus: 'Pending Review',
      demoApprovedAt: null,
      demoFeedbackDraft: '',
      developerFeedbackLog: [],
      pendingDemoRefresh: false,
      stage: 'requirements',
      createdAt: now,
      updatedAt: now,
      analysis: null,
      updatedRequirements: [],
      requirementChat: payload.requirementChat || [],
      featureChat: [],
      documentationVersions: [],
      demoVersions: [],
      syncState: {
        demoOutdated: false,
        outdatedReason: '',
        affectedFeatures: [],
        affectedDocSections: [],
        reqConflicts: [],
        lastSyncedAt: now,
      },
      generatedWebsite: null,
      demoVideo: null,
      features: generateFeatureRecommendations(payload.category),
      documentation: null,
      demoConfig: {
        brandName: payload.name.trim(),
        tagline:
          payload.description?.trim() ||
          `Modern ${payload.category} tailored to verified client requirements`,
        heroCta:
          payload.category === 'Restaurant Website'
            ? 'Explore Menu & Order'
            : payload.category === 'E-commerce Website'
            ? 'Shop Collection'
            : payload.category === 'Hospital Management System'
            ? 'Book Appointment'
            : 'Get Started',
        accentColor: '#2563EB',
        contactEmail: `contact@${payload.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'project'}.example`,
        contactPhone: '+91 98000 00000',
        location: 'Bengaluru, India',
        revision: 1,
      },
      feedbackLog: [],
      history: [
        makeHistoryEntry('Project Created', `Intake submitted for ${payload.category}.`, 'project'),
      ],
    };

    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectIdState(id);
    return newProject;
  }, []);

  const updateProject = useCallback((id, updater, historyEntry = null) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== id) return proj;
        const patch = typeof updater === 'function' ? updater(proj) : updater;
        const nextHistory = historyEntry
          ? [
              ...(proj.history || []),
              makeHistoryEntry(historyEntry.action, historyEntry.detail, historyEntry.type || 'general'),
            ]
          : proj.history || [];
        return {
          ...proj,
          ...patch,
          updatedAt: new Date().toISOString(),
          history: nextHistory,
        };
      })
    );
  }, []);

  const deleteProject = useCallback(
    (id) => {
      setProjects((prev) => {
        const remaining = prev.filter((p) => p.id !== id);
        if (activeProjectId === id) {
          setActiveProjectIdState(remaining[0]?.id || null);
        }
        return remaining;
      });
      pushToast('Project deleted.', 'info');
    },
    [activeProjectId, pushToast]
  );

  const regenerateProjectDocs = useCallback(
    (id, options = {}) => {
      const { preserveEdits = false, resetDemoReview = false } = options;
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== id) return proj;
          const documentation = preserveEdits
            ? refreshDocumentationWithFeatures(proj, proj.documentation)
            : generateDocumentation(proj);
          const acceptedCount = (proj.features || []).filter((f) => f.status === 'accepted').length;
          const shouldBumpRevision = Boolean(resetDemoReview || proj.pendingDemoRefresh);
          const nextRevision = shouldBumpRevision
            ? (proj.demoConfig?.revision || 1) + 1
            : proj.demoConfig?.revision || 1;
          const nextDemoReviewStatus = shouldBumpRevision
            ? 'Pending Review'
            : proj.demoReviewStatus || 'Pending Review';
          const nextStatus =
            shouldBumpRevision && proj.status !== 'Client Approved' && proj.status !== 'Ready for Development'
              ? 'Demo Ready'
              : proj.status === 'Client Approved' || proj.status === 'Ready for Development'
              ? proj.status
              : 'Documentation Ready';
          const nextDemoStatus = shouldBumpRevision
            ? proj.demoStatus === 'Client Approved'
              ? proj.demoStatus
              : 'Revised Demo'
            : proj.demoStatus || 'Draft';

          return {
            ...proj,
            documentation,
            demoConfig: {
              ...(proj.demoConfig || {}),
              revision: nextRevision,
            },
            demoReviewStatus: nextDemoReviewStatus,
            demoApprovedAt: shouldBumpRevision ? null : proj.demoApprovedAt || null,
            pendingDemoRefresh: false,
            stage: proj.stage === 'approved' ? 'approved' : 'documentation',
            status: nextStatus,
            demoStatus: nextDemoStatus,
            updatedAt: new Date().toISOString(),
            history: [
              ...(proj.history || []),
              makeHistoryEntry(
                preserveEdits ? 'Documentation & Demo Updated' : 'Documentation Generated',
                preserveEdits
                  ? `Synced latest ${acceptedCount} accepted feature(s) (Demo v${nextRevision}); manual brief edits preserved${shouldBumpRevision ? ' and demo review reset to Pending Review' : ''}.`
                  : `Compiled 11-section brief from ${acceptedCount} accepted feature(s).`,
                'docs_updated'
              ),
            ],
          };
        })
      );
      pushToast(
        preserveEdits
          ? 'Documentation & demo updated! Review the revised demo below.'
          : 'Project documentation generated from accepted features.',
        'success'
      );
    },
    [pushToast]
  );

  const syncAndRefreshProject = useCallback(
    (id, reason = 'Manual sync from Screen 3') => {
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== id) return proj;
          const nowIso = new Date().toISOString();
          const prevDocVersions = proj.documentationVersions || [];
          const nextDocVersions = proj.documentation
            ? [
                {
                  version: prevDocVersions.length + 1,
                  createdAt: proj.documentation.lastGeneratedAt || nowIso,
                  reason: `Archived before: ${reason}`,
                  snapshot: proj.documentation,
                },
                ...prevDocVersions,
              ].slice(0, 10)
            : prevDocVersions;

          const prevDemoVersions = proj.demoVersions || [];
          const nextDemoVersions = [
            {
              version: proj.demoConfig?.revision || 1,
              createdAt: nowIso,
              reason: `Archived before: ${reason}`,
              brandName: proj.demoConfig?.brandName || proj.name,
              accentColor: proj.demoConfig?.accentColor || '#2563EB',
              acceptedFeatures: (proj.features || [])
                .filter((f) => f.status === 'accepted')
                .map((f) => f.name),
            },
            ...prevDemoVersions,
          ].slice(0, 10);

          const refreshedDoc = proj.documentation
            ? refreshDocumentationWithFeatures(proj, proj.documentation)
            : generateDocumentation(proj, { isAutoDraft: false });

          const nextRevision = (proj.demoConfig?.revision || 1) + 1;
          const acceptedCount = (proj.features || []).filter((f) => f.status === 'accepted').length;

          return {
            ...proj,
            documentation: refreshedDoc,
            documentationVersions: nextDocVersions,
            demoVersions: nextDemoVersions,
            demoConfig: { ...(proj.demoConfig || {}), revision: nextRevision },
            demoReviewStatus: 'Pending Review',
            demoApprovedAt: null,
            pendingDemoRefresh: false,
            syncState: {
              demoOutdated: false,
              outdatedReason: '',
              affectedFeatures: [],
              affectedDocSections: [],
              reqConflicts: [],
              lastSyncedAt: nowIso,
            },
            updatedAt: nowIso,
            history: [
              ...(proj.history || []),
              makeHistoryEntry(
                'Documentation & Demo Synchronized',
                `Updated doc & demo to v${nextRevision} with ${acceptedCount} accepted feature(s). Previous versions archived; approval reset to Pending Review.`,
                'sync_refresh'
              ),
            ],
          };
        })
      );
      pushToast('Documentation & demo updated! Previous versions preserved in history.', 'success');
    },
    [pushToast]
  );

  const resetDemoWorkspace = useCallback(() => {
    resetAllStorage();
    setProjects(SAMPLE_PROJECTS);
    setActiveProjectIdState(SAMPLE_PROJECTS[0]?.id || null);
    setProfileState(DEFAULT_DEVELOPER_PROFILE);
    setNotificationsState(DEFAULT_NOTIFICATIONS);
    setThemeState('light');
    saveProjects(SAMPLE_PROJECTS);
    saveAuthState({
      isAuthenticated: true,
      email: DEFAULT_DEVELOPER_PROFILE.email,
      rememberMe: true,
      loggedInAt: new Date().toISOString(),
    });
    pushToast('Sample workspace data restored.', 'success');
  }, [pushToast]);

  const value = {
    projects,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    getProjectById,
    createProject,
    updateProject,
    deleteProject,
    regenerateProjectDocs,
    syncAndRefreshProject,
    auth,
    login,
    logout,
    theme,
    setTheme,
    toggleTheme,
    profile,
    updateProfile,
    notifications,
    updateNotifications,
    toasts,
    pushToast,
    dismissToast,
    resetDemoWorkspace,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>');
  }
  return ctx;
}
