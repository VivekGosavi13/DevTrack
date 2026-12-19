import api from './api';

export async function getStats() {
  const { data } = await api.get('/dashboard/stats');
  return data.data.stats;
}

export async function getChart() {
  const { data } = await api.get('/dashboard/chart');
  return data.data.chart;
}

export async function getProjectProgress() {
  const { data } = await api.get('/dashboard/project-progress');
  return { items: data.data.items, total: data.data.total };
}

export async function getUpcomingTasks() {
  const { data } = await api.get('/dashboard/upcoming-tasks');
  return data.data.tasks;
}

export async function getRecentActivity() {
  const { data } = await api.get('/dashboard/activity');
  return data.data.activity;
}
