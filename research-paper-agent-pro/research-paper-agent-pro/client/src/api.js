const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8787/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options
  });
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).error; } catch { detail = await res.text(); }
    throw new Error(detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  health: () => request('/health'),
  agents: () => request('/agents'),
  listProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (body) => request('/projects', { method: 'POST', body: JSON.stringify(body) }),
  uploadProject: (formData) => request('/projects/upload', { method: 'POST', body: formData }),
  listJobs: () => request('/jobs'),
  getJob: (id) => request(`/jobs/${id}`),
  createWorkflow: (body) => request('/jobs/workflows', { method: 'POST', body: JSON.stringify(body) }),
  cancelJob: (id) => request(`/jobs/${id}/cancel`, { method: 'POST' }),
  listPrompts: () => request('/prompts'),
  updatePrompt: (agentId, content) => request(`/prompts/${agentId}`, { method: 'PUT', body: JSON.stringify({ content }) }),
  testLlm: () => request('/llm/test'),
  eventSourceUrl: (jobId) => `${API_BASE}/jobs/${jobId}/events`,
  exportUrl: (jobId) => `${API_BASE}/jobs/${jobId}/export`
};
