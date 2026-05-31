const BASE = '/api';

async function request(url, opts = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  // Notes
  notes: {
    list: (params) => request(`/notes?${new URLSearchParams(params)}`),
    search: (q) => request(`/notes/search?q=${encodeURIComponent(q)}`),
    get: (id) => request(`/notes/${id}`),
    create: (data) => request('/notes', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/notes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
    backlinks: (id) => request(`/notes/${id}/backlinks`),
    star: (id) => request(`/notes/${id}/star`, { method: 'PATCH' }),
    starred: () => request('/notes/starred'),
  },

  // Tags
  tags: {
    list: () => request('/tags'),
    delete: (id) => request(`/tags/${id}`, { method: 'DELETE' }),
  },

  // Graph
  graph: {
    get: (tag) => request(`/graph${tag ? `?tag=${encodeURIComponent(tag)}` : ''}`),
  },

  // Journal
  journal: {
    today: () => request('/journal/today'),
    template: () => request('/journal/template'),
    updateTemplate: (template) =>
      request('/journal/template', { method: 'PUT', body: JSON.stringify({ template }) }),
    streak: () => request('/journal/streak'),
    heatmap: (year) => request(`/journal/heatmap${year ? `?year=${year}` : ''}`),
  },

  // Export
  export: {
    note: (id) => `${BASE}/export/note/${id}`,
    vault: () => `${BASE}/export/vault`,
    import: (formData) => fetch(`${BASE}/export/import`, { method: 'POST', body: formData }).then(r => r.json()),
    uploadCover: (formData) => fetch(`${BASE}/export/upload-cover`, { method: 'POST', body: formData }).then(r => r.json()),
  },
};
