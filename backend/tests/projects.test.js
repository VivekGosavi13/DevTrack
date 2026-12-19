'use strict';

const { signedInUser, createProject, createTask, request, app } = require('./helpers/client');

describe('Projects', () => {
  it('creates a project owned by the signed-in user', async () => {
    const { agent, user } = await signedInUser();
    const res = await createProject(agent, { name: 'Portfolio', description: 'My site', color: '#6366F1', status: 'Active' });

    expect(res.status).toBe(201);
    expect(res.body.data.project.name).toBe('Portfolio');
    expect(res.body.data.project.status).toBe('Active');
    expect(res.body.data.project.progress).toBe(0);
    expect(res.body.data.project.taskCount).toBe(0);
    expect(user.email).toBeDefined();
  });

  it('validates required fields and bad values', async () => {
    const { agent } = await signedInUser();

    const missingName = await agent.post('/api/projects').send({ description: 'no name' });
    expect(missingName.status).toBe(400);
    expect(missingName.body.errors.some((error) => error.field === 'name')).toBe(true);

    const badStatus = await agent.post('/api/projects').send({ name: 'X project', status: 'Nonsense' });
    expect(badStatus.status).toBe(400);

    const badColor = await agent.post('/api/projects').send({ name: 'X project', color: 'blue' });
    expect(badColor.status).toBe(400);
  });

  it('lists only the signed-in user projects', async () => {
    const first = await signedInUser();
    const second = await signedInUser();

    await createProject(first.agent, { name: 'First project' });
    await createProject(second.agent, { name: 'Second project' });

    const list = await first.agent.get('/api/projects');
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    expect(list.body.data.items[0].name).toBe('First project');
    expect(list.body.meta.total).toBe(1);
  });

  it('returns project detail with task counts', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Counted project' })).body.data.project;

    await createTask(agent, project.id, { title: 'One', status: 'Done' });
    await createTask(agent, project.id, { title: 'Two', status: 'To Do', dueDate: new Date(Date.now() - 86400000).toISOString() });
    await createTask(agent, project.id, { title: 'Three', status: 'In Progress' });

    const detail = await agent.get(`/api/projects/${project.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.project.taskCount).toBe(3);
    expect(detail.body.data.project.completedTaskCount).toBe(1);
    expect(detail.body.data.project.progress).toBe(33);
    expect(detail.body.data.project.counts.pending).toBe(1);
    expect(detail.body.data.project.counts.inProgress).toBe(1);
    expect(detail.body.data.project.counts.overdue).toBe(1);
  });

  it('updates a project', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Before' })).body.data.project;

    const res = await agent.put(`/api/projects/${project.id}`).send({ name: 'After', status: 'On Hold' });
    expect(res.status).toBe(200);
    expect(res.body.data.project.name).toBe('After');
    expect(res.body.data.project.status).toBe('On Hold');
  });

  it('archives and restores a project', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Archivable', status: 'Active' })).body.data.project;

    const archived = await agent.patch(`/api/projects/${project.id}/archive`);
    expect(archived.status).toBe(200);
    expect(archived.body.data.project.status).toBe('Archived');

    const hidden = await agent.get('/api/projects');
    expect(hidden.body.data.items).toHaveLength(0);

    const withArchived = await agent.get('/api/projects?includeArchived=true');
    expect(withArchived.body.data.items).toHaveLength(1);

    const restored = await agent.patch(`/api/projects/${project.id}/restore`);
    expect(restored.status).toBe(200);
    expect(restored.body.data.project.status).toBe('Active');
  });

  it('deletes a project and cascades to its tasks', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Doomed' })).body.data.project;
    await createTask(agent, project.id, { title: 'Child task one' });
    await createTask(agent, project.id, { title: 'Child task two' });

    const res = await agent.delete(`/api/projects/${project.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.deletedTaskCount).toBe(2);

    const gone = await agent.get(`/api/projects/${project.id}`);
    expect(gone.status).toBe(404);

    const tasks = await agent.get('/api/tasks');
    expect(tasks.body.data.items).toHaveLength(0);
  });

  it('supports search, status filter, sorting and pagination', async () => {
    const { agent } = await signedInUser();
    await createProject(agent, { name: 'Alpha site', status: 'Active' });
    await createProject(agent, { name: 'Beta site', status: 'Planning' });
    await createProject(agent, { name: 'Gamma tool', status: 'Active' });

    const search = await agent.get('/api/projects?search=site');
    expect(search.body.data.items).toHaveLength(2);

    const filtered = await agent.get('/api/projects?status=Active');
    expect(filtered.body.data.items).toHaveLength(2);

    const sorted = await agent.get('/api/projects?sort=name');
    expect(sorted.body.data.items.map((p) => p.name)).toEqual(['Alpha site', 'Beta site', 'Gamma tool']);

    const paged = await agent.get('/api/projects?page=2&limit=2&sort=name');
    expect(paged.body.data.items).toHaveLength(1);
    expect(paged.body.meta).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('sorts by progress', async () => {
    const { agent } = await signedInUser();
    const low = (await createProject(agent, { name: 'Low progress' })).body.data.project;
    const high = (await createProject(agent, { name: 'High progress' })).body.data.project;

    await createTask(agent, low.id, { title: 'Only task' });
    await createTask(agent, high.id, { title: 'Done task', status: 'Done' });

    const res = await agent.get('/api/projects?sort=-progress');
    expect(res.body.data.items[0].name).toBe('High progress');
    expect(res.body.data.items[0].progress).toBe(100);
  });

  it('returns 404 for a missing project and 400 for an invalid id', async () => {
    const { agent } = await signedInUser();

    const missing = await agent.get('/api/projects/64b7f1f1f1f1f1f1f1f1f1f1');
    expect(missing.status).toBe(404);

    const invalid = await agent.get('/api/projects/not-an-id');
    expect(invalid.status).toBe(400);
  });

  it('rejects unauthenticated access', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });
});
