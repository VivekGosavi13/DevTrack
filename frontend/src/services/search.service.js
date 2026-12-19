import api from './api';

export async function search(term) {
  const { data } = await api.get('/search', { params: { q: term } });
  return data.data;
}
