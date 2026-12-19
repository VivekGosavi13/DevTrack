'use strict';

const { signedInUser, createProject, createTask } = require('./helpers/client');

describe('Tasks', () => {
  async function setup() {
    const session = await signedInUser();
    const project = (await createProject(session.agent, { name: 'Task project' })).body.data.project;
    return { ...session, project };
  }

  it('creates a task inside an owned project', async () => {
    const { agent, project } = await setup();
    const res = await createTask(agent, project.id, {
      title: 'Wire up the API',
      description: 'Connect the frontend to Express',
      priority: 'High',
      tags: ['backend', 'api'],
    });

    expect(res.status).toBe(201);
    const task = res.body.data.task;
    expect(task.title).toBe('Wire up the API');
    expect(task.status).toBe('To Do');
    expect(task.priority).toBe('High');
    expect(task.tags).toEqual(['backend', 'api']);
    expect(task.project.id).toBe(project.id);
    expect(task.isOverdue).toBe(false);
  });

  it('rejects invalid task input', async () => {
    const { agent, project } = await setup();

    const noTitle = await agent.post('/api/tasks').send({ project: project.id });
    expect(noTitle.status).toBe(400);
    expect(noTitle.body.errors.some((error) => error.field === 'title')).toBe(true);

    const badPriority = await agent.post('/api/tasks').send({ title: 'Bad priority', project: project.id, priority: 'ASAP' });
    expect(badPriority.status).toBe(400);

    const badProject = await agent.post('/api/tasks').send({ title: 'Bad project', project: 'not-an-object-id' });
    expect(badProject.status).toBe(400);

    const missingProject = await agent.post('/api/tasks').send({ title: 'No project', project: '64b7f1f1f1f1f1f1f1f1f1f1' });
    expect(missingProject.status).toBe(404);
  });

  it('lists, filters and paginates tasks', async () => {
    const { agent, project } = await setup();
    await createTask(agent, project.id, { title: 'Alpha bug', priority: 'Urgent', status: 'To Do', tags: ['bug'] });
    await createTask(agent, project.id, { title: 'Beta feature', priority: 'Low', status: 'In Progress' });
    await createTask(agent, project.id, { title: 'Gamma docs', priority: 'Medium', status: 'Done' });

    const all = await agent.get('/api/tasks');
    expect(all.body.data.items).toHaveLength(3);
    expect(all.body.meta.total).toBe(3);

    const byStatus = await agent.get('/api/tasks?status=In Progress');
    expect(byStatus.body.data.items).toHaveLength(1);
    expect(byStatus.body.data.items[0].title).toBe('Beta feature');

    const byPriority = await agent.get('/api/tasks?priority=Urgent');
    expect(byPriority.body.data.items).toHaveLength(1);

    const bySearch = await agent.get('/api/tasks?search=docs');
    expect(bySearch.body.data.items).toHaveLength(1);

    const byTag = await agent.get('/api/tasks?tag=bug');
    expect(byTag.body.data.items).toHaveLength(1);

    const paged = await agent.get('/api/tasks?page=1&limit=2&sort=title');
    expect(paged.body.data.items).toHaveLength(2);
    expect(paged.body.meta.totalPages).toBe(2);
  });

  it('filters overdue tasks', async () => {
    const { agent, project } = await setup();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const tomorrow = new Date(Date.now() + 86400000).toISOString();

    await createTask(agent, project.id, { title: 'Late task', dueDate: yesterday });
    await createTask(agent, project.id, { title: 'Future task', dueDate: tomorrow });
    await createTask(agent, project.id, { title: 'Late but done', dueDate: yesterday, status: 'Done' });

    const overdue = await agent.get('/api/tasks?overdue=true');
    expect(overdue.body.data.items).toHaveLength(1);
    expect(overdue.body.data.items[0].title).toBe('Late task');
    expect(overdue.body.data.items[0].isOverdue).toBe(true);
  });

  it('sorts by due date with undated tasks last', async () => {
    const { agent, project } = await setup();
    await createTask(agent, project.id, { title: 'No date' });
    await createTask(agent, project.id, { title: 'Later', dueDate: new Date(Date.now() + 5 * 86400000).toISOString() });
    await createTask(agent, project.id, { title: 'Sooner', dueDate: new Date(Date.now() + 86400000).toISOString() });

    const res = await agent.get('/api/tasks?sort=dueDate');
    expect(res.body.data.items.map((task) => task.title)).toEqual(['Sooner', 'Later', 'No date']);
  });

  it('updates a task and moves it between projects', async () => {
    const { agent, project } = await setup();
    const other = (await createProject(agent, { name: 'Second project' })).body.data.project;
    const task = (await createTask(agent, project.id, { title: 'Move me' })).body.data.task;

    const res = await agent.put(`/api/tasks/${task.id}`).send({ title: 'Moved task', project: other.id, priority: 'Urgent' });
    expect(res.status).toBe(200);
    expect(res.body.data.task.title).toBe('Moved task');
    expect(res.body.data.task.project.id).toBe(other.id);
    expect(res.body.data.task.priority).toBe('Urgent');
  });

  it('sets and clears completedAt when the status changes', async () => {
    const { agent, project } = await setup();
    const task = (await createTask(agent, project.id, { title: 'Status task' })).body.data.task;
    expect(task.completedAt).toBeNull();

    const done = await agent.patch(`/api/tasks/${task.id}/status`).send({ status: 'Done' });
    expect(done.status).toBe(200);
    expect(done.body.data.task.completedAt).not.toBeNull();

    const reopened = await agent.patch(`/api/tasks/${task.id}/status`).send({ status: 'In Progress' });
    expect(reopened.body.data.task.completedAt).toBeNull();

    const invalid = await agent.patch(`/api/tasks/${task.id}/status`).send({ status: 'Blocked' });
    expect(invalid.status).toBe(400);
  });

  it('deletes a task', async () => {
    const { agent, project } = await setup();
    const task = (await createTask(agent, project.id, { title: 'Delete me' })).body.data.task;

    const res = await agent.delete(`/api/tasks/${task.id}`);
    expect(res.status).toBe(200);

    const gone = await agent.get(`/api/tasks/${task.id}`);
    expect(gone.status).toBe(404);
  });

  it('returns 404 for another user task', async () => {
    const owner = await setup();
    const intruder = await signedInUser();
    const task = (await createTask(owner.agent, owner.project.id, { title: 'Private task' })).body.data.task;

    const res = await intruder.agent.get(`/api/tasks/${task.id}`);
    expect(res.status).toBe(404);
  });

  it('rejects an invalid task id', async () => {
    const { agent } = await setup();
    const res = await agent.get('/api/tasks/12345');
    expect(res.status).toBe(400);
  });
});
