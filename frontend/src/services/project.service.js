import api from './api';

export async function listProjects(params = {}) {
  const { data } = await api.get('/projects', { params });
  return { items: data.data.items, meta: data.meta };
}

export async function getProject(id) {
  const { data } = await api.get(`/projects/${id}`);
  return data.data.project;
}

export async function createProject(payload) {
  const { data } = await api.post('/projects', payload);
  return data.data.project;
}

export async function updateProject(id, payload) {
  const { data } = await api.put(`/projects/${id}`, payload);
  return data.data.project;
}

export async function deleteProject(id) {
  const { data } = await api.delete(`/projects/${id}`);
  return data.data;
}

export async function archiveProject(id) {
  const { data } = await api.patch(`/projects/${id}/archive`);
  return data.data.project;
}

export async function restoreProject(id) {
  const { data } = await api.patch(`/projects/${id}/restore`);
  return data.data.project;
}

export async function listProjectOptions() {
  const { data } = await api.get('/projects/options');
  return data.data.projects;
}
