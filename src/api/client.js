const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('ah_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('ah_token', token);
  else localStorage.removeItem('ah_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && !path.startsWith('/auth/login')) {
    setToken(null);
    window.dispatchEvent(new Event('ah-unauthorized'));
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.message) message = errJson.message;
    } catch {
      const text = await res.text().catch(() => '');
      if (text) message = text;
    }
    throw new Error(message);
  }

  if (res.status === 204) return null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return null;
}

export const api = {
  // Auth & Team
  login: (identifier, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),
  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
  resetUserPassword: (id) => request(`/auth/reset-user-password/${id}`, { method: 'POST' }),
  getMyTeam: (fy) => request(fy ? `/auth/team?fy=${encodeURIComponent(fy)}` : '/auth/team'),
  importUsers: (csvText, defaultPassword = 'Wecome@123') =>
    request('/auth/import-users', { method: 'POST', body: JSON.stringify({ csvText, defaultPassword }) }),

  // Ideas
  getIdeas: (fy) => request(fy ? `/ideas?fy=${encodeURIComponent(fy)}` : '/ideas'),
  createIdea: (data) => request('/ideas', { method: 'POST', body: JSON.stringify(data) }),
  voteIdea: (id) => request(`/ideas/${id}/vote`, { method: 'POST' }),
  approveIdea: (id) => request(`/ideas/${id}/approve`, { method: 'POST' }),
  rejectIdea: (id, reason) => request(`/ideas/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  addIdeaComment: (id, data) => request(`/ideas/${id}/comments`, { method: 'POST', body: JSON.stringify(data) }),

  // Requests
  getRequests: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    return request(`/requests${qs ? `?${qs}` : ''}`);
  },
  createRequest: (data) => request('/requests', { method: 'POST', body: JSON.stringify(data) }),
  pickRequest: (code, data) => request(`/requests/${code}/pick`, { method: 'POST', body: JSON.stringify(data) }),
  approveRequest: (code) => request(`/requests/${code}/approve`, { method: 'POST' }),
  rejectRequest: (code, reason) => request(`/requests/${code}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  redirectRequest: (code, data) => request(`/requests/${code}/redirect`, { method: 'POST', body: JSON.stringify(data) }),
  closeDuplicate: (code) => request(`/requests/${code}/close-duplicate`, { method: 'POST' }),
  addTeammate: (code, data) => request(`/requests/${code}/team`, { method: 'POST', body: JSON.stringify(data) }),
  removeTeammate: (code, name) => request(`/requests/${code}/team/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  updateProgress: (code, data) => request(`/requests/${code}/progress`, { method: 'PUT', body: JSON.stringify(data) }),
  uploadAttachments: (code, files, kind = 'request') => {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    return request(`/requests/${code}/attachments?kind=${encodeURIComponent(kind)}`, {
      method: 'POST',
      body: fd,
    });
  },

  // Copilot
  analyzeCopilot: (title, description) =>
    request('/copilot/analyze', { method: 'POST', body: JSON.stringify({ title, description }) }),
  getCopilotRules: () => request('/copilot/rules'),
  createCopilotRule: (data) => request('/copilot/rules', { method: 'POST', body: JSON.stringify(data) }),
  deleteCopilotRule: (id) => request(`/copilot/rules/${id}`, { method: 'DELETE' }),

  // Analytics & Users
  getFinancialYears: () => request('/analytics/financial-years'),
  getLeaderboard: (fy) => request(fy ? `/analytics/leaderboard?fy=${encodeURIComponent(fy)}` : '/analytics/leaderboard'),
  getMyPoints: (fy) => request(fy ? `/analytics/my-points?fy=${encodeURIComponent(fy)}` : '/analytics/my-points'),
  getDashboard: (fy) => request(fy ? `/analytics/dashboard?fy=${encodeURIComponent(fy)}` : '/analytics/dashboard'),
  getReports: (fy) => request(fy ? `/analytics/reports?fy=${encodeURIComponent(fy)}` : '/analytics/reports'),
  getUsers: () => request('/analytics/users'),
  createUser: (data) => request('/analytics/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) => request(`/analytics/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id) => request(`/analytics/users/${id}`, { method: 'DELETE' }),
};
