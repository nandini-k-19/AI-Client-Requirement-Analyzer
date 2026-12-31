/**
 * DevBrief REST API client wired to the FastAPI backend.
 * Stores only the JWT token in localStorage; never embeds AI or DB keys.
 */

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_BASE = (RAW_API_BASE || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')).replace(/\/$/, '');
const TOKEN_KEY = 'devbrief_jwt_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  if (!API_BASE) {
    throw new Error('VITE_API_BASE_URL is not configured for production. Set it in your Vercel environment variables.');
  }
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(`Cannot reach DevBrief backend at ${API_BASE}. Make sure FastAPI is running.`);
  }

  if (options.expectBlob) {
    if (!res.ok) {
      const msg = await extractErrorMessage(res);
      throw new Error(msg);
    }
    return res.blob();
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const errMsg =
      data?.error?.message ||
      (typeof data?.detail === 'string' ? data.detail : null) ||
      `Request failed (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.code = data?.error?.code || `HTTP_${res.status}`;
    throw err;
  }
  return data;
}

async function extractErrorMessage(res) {
  try {
    const data = await res.json();
    return data?.error?.message || data?.detail || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

export const api = {
  baseUrl: API_BASE,
  health: () => request('/health'),

  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  profile: () => request('/auth/profile'),
  updateProfile: (name) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify({ name }) }),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),
  deleteAccount: () => request('/auth/account', { method: 'DELETE' }),

  // Workspace Dashboard
  workspaceOverview: () => request('/workspace/overview'),
  workspaceHistory: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.project_id) qs.set('project_id', String(params.project_id));
    if (params.activity_type && params.activity_type !== 'all') qs.set('activity_type', params.activity_type);
    if (params.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/workspace/history${suffix}`);
  },
  workspaceLibrary: () => request('/workspace/library'),
  workspaceConnectors: () => request('/workspace/connectors'),
  exportAccountData: () => request('/workspace/export'),
  downloadByPath: (path) => request(path, { expectBlob: true }),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, newPassword) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password: newPassword }),
    }),
  demoInfo: () => request('/auth/demo-info'),
  demoLogin: () => request('/auth/demo-login', { method: 'POST' }),

  // Projects
  listProjects: () => request('/projects'),
  createProject: (payload) => request('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  getProject: (id) => request(`/projects/${id}`),
  updateProject: (id, payload) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // Screen 1
  addRequirement: (id, payload) =>
    request(`/projects/${id}/requirements`, { method: 'POST', body: JSON.stringify(payload) }),
  updateRequirement: (id, reqId, payload) =>
    request(`/projects/${id}/requirements/${reqId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRequirement: (id, reqId) =>
    request(`/projects/${id}/requirements/${reqId}`, { method: 'DELETE' }),
  analyze: (id) => request(`/projects/${id}/analyze`, { method: 'POST' }),
  reanalyze: (id, updated_description) =>
    request(`/projects/${id}/reanalyze`, {
      method: 'POST',
      body: JSON.stringify({ updated_description }),
    }),
  getAnalysis: (id) => request(`/projects/${id}/analysis`),
  getQuestions: (id) => request(`/projects/${id}/questions`),
  addQuestion: (id, payload) =>
    request(`/projects/${id}/questions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateQuestion: (id, questionId, question_text) =>
    request(`/projects/${id}/questions/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify({ question_text }),
    }),
  deleteQuestion: (id, questionId) =>
    request(`/projects/${id}/questions/${questionId}`, {
      method: 'DELETE',
    }),
  submitAnswers: (id, answers) =>
    request(`/projects/${id}/answers`, { method: 'POST', body: JSON.stringify({ answers }) }),
  confirmRequirements: (id) => request(`/projects/${id}/confirm`, { method: 'POST' }),

  // Screen 2
  getFeatures: (id) => request(`/projects/${id}/features`),
  addFeature: (id, payload) =>
    request(`/projects/${id}/features`, { method: 'POST', body: JSON.stringify(payload) }),
  updateFeature: (id, featureId, payload) =>
    request(`/projects/${id}/features/${featureId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteFeature: (id, featureId) =>
    request(`/projects/${id}/features/${featureId}`, { method: 'DELETE' }),
  recommendMoreFeatures: (id, focus = '') =>
    request(`/projects/${id}/features/recommend`, {
      method: 'POST',
      body: JSON.stringify({ focus }),
    }),

  // Cross-screen sync & AI chat
  getSyncStatus: (id) => request(`/projects/${id}/sync-status`),
  projectChat: (id, payload) =>
    request(`/projects/${id}/chat`, { method: 'POST', body: JSON.stringify(payload) }),
  syncUpdate: (id) => request(`/projects/${id}/sync-update`, { method: 'POST' }),

  // Screen 2 & 3 — Documentation, Chat-Update, DOCX/PDF & Website
  generateBrief: (id) => request(`/projects/${id}/brief/generate`, { method: 'POST' }),
  getBrief: (id) => request(`/projects/${id}/brief`),
  updateBrief: (id, payload) =>
    request(`/projects/${id}/brief`, { method: 'PUT', body: JSON.stringify(payload) }),
  chatUpdateBrief: (id, payload) =>
    request(`/projects/${id}/brief/chat-update`, { method: 'POST', body: JSON.stringify(payload) }),
  downloadBriefPdf: (id) => request(`/projects/${id}/brief/pdf`, { expectBlob: true }),
  downloadBriefDocx: (id) => request(`/projects/${id}/brief/docx`, { expectBlob: true }),
  downloadWebsiteHtml: (id) => request(`/projects/${id}/website?download=true`, { expectBlob: true }),
  downloadWebsiteFormat: (id, format = 'zip') =>
    request(`/projects/${id}/website/download?format=${encodeURIComponent(format)}`, { expectBlob: true }),

  // Reference images
  listProjectImages: (id) => request(`/projects/${id}/images`),
  uploadProjectImages: async (id, fileList) => {
    const token = getToken();
    const form = new FormData();
    Array.from(fileList).forEach((f) => form.append('files', f));
    const res = await fetch(`${API_BASE}/projects/${id}/images`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.error?.message || `Image upload failed (${res.status})`);
    }
    return data;
  },
  fetchProjectImageBlob: (id, imageId) =>
    request(`/projects/${id}/images/${imageId}/file`, { expectBlob: true }),
  deleteProjectImage: (id, imageId) =>
    request(`/projects/${id}/images/${imageId}`, { method: 'DELETE' }),

  // Demo & approval
  getDemo: (id) => request(`/projects/${id}/demo`),
  approveDemo: (id, comment = '') =>
    request(`/projects/${id}/demo/approval`, { method: 'POST', body: JSON.stringify({ comment }) }),
  requestChanges: (id, feedback) =>
    request(`/projects/${id}/demo/request-changes`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    }),
};
