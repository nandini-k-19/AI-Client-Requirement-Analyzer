const STORAGE_KEYS = {
  PROJECTS: 'devbrief_projects_v1',
  ACTIVE_PROJECT: 'devbrief_active_project_v1',
  AUTH: 'devbrief_auth_v1',
  THEME: 'devbrief_theme_v1',
  PROFILE: 'devbrief_profile_v1',
  NOTIFICATIONS: 'devbrief_notifications_v1',
};

export function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Failed reading localStorage key "${key}":`, err);
    return fallback;
  }
}

export function safeWriteJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`Failed writing localStorage key "${key}":`, err);
    return false;
  }
}

export function loadProjects(fallback) {
  return safeReadJSON(STORAGE_KEYS.PROJECTS, fallback);
}

export function saveProjects(projects) {
  return safeWriteJSON(STORAGE_KEYS.PROJECTS, projects);
}

export function loadActiveProjectId() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.ACTIVE_PROJECT) || null;
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id) {
  try {
    if (id) {
      window.localStorage.setItem(STORAGE_KEYS.ACTIVE_PROJECT, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.ACTIVE_PROJECT);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadAuthState() {
  return safeReadJSON(STORAGE_KEYS.AUTH, {
    isAuthenticated: false,
    email: '',
    rememberMe: true,
    loggedInAt: null,
  });
}

export function saveAuthState(authState) {
  return safeWriteJSON(STORAGE_KEYS.AUTH, authState);
}

export function clearAuthState() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH);
  } catch {
    // ignore
  }
}

export function loadTheme() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

export function loadProfile(fallback) {
  return safeReadJSON(STORAGE_KEYS.PROFILE, fallback);
}

export function saveProfile(profile) {
  return safeWriteJSON(STORAGE_KEYS.PROFILE, profile);
}

export function loadNotifications(fallback) {
  return safeReadJSON(STORAGE_KEYS.NOTIFICATIONS, fallback);
}

export function saveNotifications(notifications) {
  return safeWriteJSON(STORAGE_KEYS.NOTIFICATIONS, notifications);
}

export function resetAllStorage() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  });
}
