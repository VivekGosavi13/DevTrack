'use strict';

const Task = require('../src/models/Task');
const { signedInUser, createProject, createTask } = require('./helpers/client');

describe('Dashboard', () => {
  it('returns zeroed statistics for a new user', async () => {
    const { agent } = await signedInUser();
    const res = await agent.get('/api/dashboard/stats');

    expect(res.status).toBe(200);
    expect(res.body.data.stats).toEqual({
      totalProjects: 0,
      activeProjects: 0,
      completedProjects: 0,
      totalTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      reviewTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
      upcomingDeadlines: 0,
    });
  });

  it('computes statistics from real records', async () => {
    const { agent } = await signedInUser();
    const active = (await createProject(agent, { name: 'Active one', status: 'Active' })).body.data.project;
    await createProject(agent, { name: 'Planning one', status: 'Planning' });
    await createProject(agent, { name: 'Archived one', status: 'Archived' });

    const tomorrow = new Date(Date.now() + 86400000).toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();

    await createTask(agent, active.id, { title: 'Todo task', status: 'To Do', dueDate: tomorrow });
    await createTask(agent, active.id, { title: 'Doing task', status: 'In Progress' });
    await createTask(agent, active.id, { title: 'Review task', status: 'In Review' });
    await createTask(agent, active.id, { title: 'Done task', status: 'Done' });
    await createTask(agent, active.id, { title: 'Late task', status: 'To Do', dueDate: yesterday });

    const res = await agent.get('/api/dashboard/stats');
    const stats = res.body.data.stats;

    expect(stats.totalProjects).toBe(2); // archived projects are excluded
    expect(stats.activeProjects).toBe(1);
    expect(stats.totalTasks).toBe(5);
    expect(stats.pendingTasks).toBe(2);
    expect(stats.inProgressTasks).toBe(1);
    expect(stats.reviewTasks).toBe(1);
    expect(stats.completedTasks).toBe(1);
    expect(stats.overdueTasks).toBe(1);
    expect(stats.upcomingDeadlines).toBe(1);
  });

  it('builds a zero-filled seven day completion chart', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Chart project' })).body.data.project;
    await createTask(agent, project.id, { title: 'Completed today', status: 'Done' });

    const res = await agent.get('/api/dashboard/chart');
    expect(res.status).toBe(200);
    const chart = res.body.data.chart;
    expect(chart).toHaveLength(7);
    expect(chart.reduce((sum, day) => sum + day.completed, 0)).toBe(1);
    expect(chart[6].completed).toBe(1);
    expect(chart.every((day) => typeof day.label === 'string' && day.date)).toBe(true);
  });

  it('buckets a completion by the local calendar day, not the UTC day', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Midnight project' })).body.data.project;
    const task = (await createTask(agent, project.id, { title: 'Completed after midnight', status: 'Done' })).body.data.task;

    // 00:30 local is still the previous day in UTC anywhere east of Greenwich,
    // which is exactly where the UTC-bucketed chart used to lose the count.
    const justAfterMidnight = new Date();
    justAfterMidnight.setHours(0, 30, 0, 0);
    await Task.findByIdAndUpdate(task.id, { completedAt: justAfterMidnight });

    const res = await agent.get('/api/dashboard/chart');
    const chart = res.body.data.chart;

    expect(chart.reduce((sum, day) => sum + day.completed, 0)).toBe(1);
    expect(chart[6].completed).toBe(1);
  });

  it('excludes archived projects and their tasks from every dashboard number', async () => {
    const { agent } = await signedInUser();
    const live = (await createProject(agent, { name: 'Live project', status: 'Active' })).body.data.project;
    const archived = (await createProject(agent, { name: 'Archived project', status: 'Active' })).body.data.project;
    const soon = new Date(Date.now() + 86400000).toISOString();

    await createTask(agent, live.id, { title: 'Live task', status: 'To Do' });
    await createTask(agent, archived.id, { title: 'Archived task', status: 'To Do', dueDate: soon });
    await agent.patch(`/api/projects/${archived.id}/archive`);

    const stats = (await agent.get('/api/dashboard/stats')).body.data.stats;
    expect(stats.totalProjects).toBe(1);
    expect(stats.totalTasks).toBe(1);
    expect(stats.pendingTasks).toBe(1);
    expect(stats.upcomingDeadlines).toBe(0);

    const upcoming = (await agent.get('/api/dashboard/upcoming-tasks')).body.data.tasks;
    expect(upcoming).toHaveLength(0);

    const progress = (await agent.get('/api/dashboard/project-progress')).body.data.items;
    expect(progress.map((item) => item.name)).toEqual(['Live project']);
  });

  it('returns project progress percentages', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Progress project' })).body.data.project;
    await createTask(agent, project.id, { title: 'Done', status: 'Done' });
    await createTask(agent, project.id, { title: 'Todo', status: 'To Do' });
    await createTask(agent, project.id, { title: 'Doing', status: 'In Progress' });
    await createTask(agent, project.id, { title: 'Review', status: 'In Review' });

    const res = await agent.get('/api/dashboard/project-progress');
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0]).toMatchObject({ name: 'Progress project', progress: 25, taskCount: 4, completedTaskCount: 1 });
  });

  it('returns upcoming tasks in due-date order without completed ones', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Upcoming project' })).body.data.project;

    await createTask(agent, project.id, { title: 'In three days', dueDate: new Date(Date.now() + 3 * 86400000).toISOString() });
    await createTask(agent, project.id, { title: 'Tomorrow', dueDate: new Date(Date.now() + 86400000).toISOString() });
    await createTask(agent, project.id, { title: 'Past', dueDate: new Date(Date.now() - 86400000).toISOString() });
    await createTask(agent, project.id, { title: 'Done soon', dueDate: new Date(Date.now() + 86400000).toISOString(), status: 'Done' });

    const res = await agent.get('/api/dashboard/upcoming-tasks');
    expect(res.status).toBe(200);
    expect(res.body.data.tasks.map((task) => task.title)).toEqual(['Tomorrow', 'In three days']);
  });

  it('records and returns recent activity', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Activity project' })).body.data.project;
    const task = (await createTask(agent, project.id, { title: 'Activity task' })).body.data.task;
    await agent.patch(`/api/tasks/${task.id}/status`).send({ status: 'Done' });

    const recent = await agent.get('/api/dashboard/activity');
    expect(recent.status).toBe(200);
    const actions = recent.body.data.activity.map((item) => item.action);
    expect(actions).toContain('project.created');
    expect(actions).toContain('task.created');
    expect(actions).toContain('task.completed');

    const full = await agent.get('/api/activity?limit=50');
    expect(full.body.data.items.length).toBeGreaterThanOrEqual(3);
    expect(full.body.meta.total).toBeGreaterThanOrEqual(3);
  });

  it('searches across projects and tasks', async () => {
    const { agent } = await signedInUser();
    const project = (await createProject(agent, { name: 'Searchable project' })).body.data.project;
    await createTask(agent, project.id, { title: 'Searchable task' });

    const res = await agent.get('/api/search?q=Searchable');
    expect(res.status).toBe(200);
    expect(res.body.data.projects).toHaveLength(1);
    expect(res.body.data.tasks).toHaveLength(1);

    const empty = await agent.get('/api/search?q=');
    expect(empty.status).toBe(400);
  });
});
