import api from './api';

export async function listActivity(params = {}) {
  const { data } = await api.get('/activity', { params });
  return { items: data.data.items, meta: data.meta };
}
