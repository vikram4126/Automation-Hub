const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return null;
}

export const api = {
  // Ideas
  getIdeas: () => request('/ideas'),
  createIdea: (data) => request('/ideas', { method: 'POST', body: JSON.stringify(data) }),
  voteIdea: (id) => request(`/ideas/${id}/vote`, { method: 'POST' }),
  approveIdea: (id) => request(`/ideas/${id}/approve`, { method: 'POST' }),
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
  redirectRequest: (code, data) => request(`/requests/${code}/redirect`, { method: 'POST', body: JSON.stringify(data) }),
  closeDuplicate: (code) => request(`/requests/${code}/close-duplicate`, { method: 'POST' }),
  addTeammate: (code, data) => request(`/requests/${code}/team`, { method: 'POST', body: JSON.stringify(data) }),
  removeTeammate: (code, name) => request(`/requests/${code}/team/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  updateProgress: (code, data) => request(`/requests/${code}/progress`, { method: 'PUT', body: JSON.stringify(data) }),

  // Copilot
  analyzeCopilot: (description) => request('/copilot/analyze', { method: 'POST', body: JSON.stringify({ description }) }),
  getCopilotRules: () => request('/copilot/rules'),
  createCopilotRule: (data) => request('/copilot/rules', { method: 'POST', body: JSON.stringify(data) }),
  deleteCopilotRule: (id) => request(`/copilot/rules/${id}`, { method: 'DELETE' }),

  // Analytics & Users
  getLeaderboard: () => request('/analytics/leaderboard'),
  getDashboard: (userName) => request(`/analytics/dashboard?userName=${encodeURIComponent(userName || 'Rahul Sharma')}`),
  getReports: () => request('/analytics/reports'),
  getUsers: () => request('/analytics/users'),
  createUser: (data) => request('/analytics/users', { method: 'POST', body: JSON.stringify(data) }),
};
