'use strict';

const { signedInUser, createProject, createTask, request, app } = require('./helpers/client');

describe('Security and isolation', () => {
  const protectedRoutes = [
    ['get', '/api/auth/me'],
    ['get', '/api/users/profile'],
    ['get', '/api/projects'],
    ['post', '/api/projects'],
    ['get', '/api/tasks'],
    ['post', '/api/tasks'],
    ['get', '/api/dashboard/stats'],
    ['get', '/api/activity'],
    ['get', '/api/search?q=test'],
  ];

  it.each(protectedRoutes)('rejects unauthenticated %s %s', async (method, path) => {
    const res = await request(app)[method](path).send({});
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('prevents one user from reading, updating or deleting another user project', async () => {
    const owner = await signedInUser();
    const intruder = await signedInUser();
    const project = (await createProject(owner.agent, { name: 'Owner only' })).body.data.project;

    expect((await intruder.agent.get(`/api/projects/${project.id}`)).status).toBe(404);
    expect((await intruder.agent.put(`/api/projects/${project.id}`).send({ name: 'Hijacked' })).status).toBe(404);
    expect((await intruder.agent.delete(`/api/projects/${project.id}`)).status).toBe(404);
    expect((await intruder.agent.patch(`/api/projects/${project.id}/archive`)).status).toBe(404);
  });

  it('prevents one user from updating or deleting another user task', async () => {
    const owner = await signedInUser();
    const intruder = await signedInUser();
    const project = (await createProject(owner.agent, { name: 'Owner project' })).body.data.project;
    const task = (await createTask(owner.agent, project.id, { title: 'Owner task' })).body.data.task;

    expect((await intruder.agent.put(`/api/tasks/${task.id}`).send({ title: 'Hijacked' })).status).toBe(404);
    expect((await intruder.agent.patch(`/api/tasks/${task.id}/status`).send({ status: 'Done' })).status).toBe(404);
    expect((await intruder.agent.delete(`/api/tasks/${task.id}`)).status).toBe(404);
  });

  it('prevents creating a task inside another user project', async () => {
    const owner = await signedInUser();
    const intruder = await signedInUser();
    const project = (await createProject(owner.agent, { name: 'Owner project' })).body.data.project;

    const res = await intruder.agent.post('/api/tasks').send({ title: 'Planted task', project: project.id });
    expect(res.status).toBe(404);
  });

  it('ignores an owner field sent by the client (mass assignment protection)', async () => {
    const first = await signedInUser();
    const second = await signedInUser();

    const res = await first.agent.post('/api/projects').send({ name: 'Sneaky project', owner: second.user.id });
    expect(res.status).toBe(201);

    const secondList = await second.agent.get('/api/projects');
    expect(secondList.body.data.items).toHaveLength(0);

    const firstList = await first.agent.get('/api/projects');
    expect(firstList.body.data.items).toHaveLength(1);
  });

  it('never exposes password hashes', async () => {
    const { agent } = await signedInUser();
    const me = await agent.get('/api/auth/me');
    const profile = await agent.get('/api/users/profile');

    expect(JSON.stringify(me.body)).not.toMatch(/\$2[aby]\$/);
    expect(JSON.stringify(profile.body)).not.toMatch(/\$2[aby]\$/);
    expect(me.body.data.user).not.toHaveProperty('password');
  });

  it('rejects malformed JSON with a readable error', async () => {
    const { agent } = await signedInUser();
    const res = await agent
      .post('/api/projects')
      .set('Content-Type', 'application/json')
      .send('{"name": "broken"');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false });
  });

  it('accepts a Bearer token as an alternative to the cookie', async () => {
    const agent = request.agent(app);
    const register = await agent.post('/api/auth/register').send({
      name: 'Bearer User',
      email: `bearer${Date.now()}@example.com`,
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    const cookie = (register.headers['set-cookie'] || []).find((value) => value.startsWith('devtrack_token='));
    const token = cookie.split(';')[0].split('=')[1];

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});
