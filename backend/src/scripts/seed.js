'use strict';

/**
 * Optional demo data seed.
 *
 * Safety rules:
 *  - Refuses to run when NODE_ENV=production.
 *  - Uses one dedicated demo account and only ever touches that account's data.
 *  - Re-running replaces the demo account's projects, tasks and activity, so it
 *    cannot create duplicate demo records and never overwrites other users.
 *
 * Run with: npm run seed   (from the project root or from backend/)
 */

const { connectDB, disconnectDB } = require('../config/db');
const { env } = require('../config/env');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Activity = require('../models/Activity');

const DEMO = {
  name: 'Demo Developer',
  email: 'demo@devtrack.dev',
  password: 'DevTrack@123',
};

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (n) => new Date(now - n * DAY);
const daysAhead = (n) => new Date(now + n * DAY);

const PROJECTS = [
  {
    key: 'portfolio',
    name: 'Personal Portfolio Website',
    description: 'A fast, accessible portfolio that shows selected projects, case studies and a short about page.',
    color: '#6366F1',
    status: 'Active',
    startDate: daysAgo(30),
    dueDate: daysAhead(20),
  },
  {
    key: 'shop',
    name: 'E-commerce Web Application',
    description: 'Storefront, cart and checkout for a small independent brand, with an admin view for inventory.',
    color: '#16A34A',
    status: 'Active',
    startDate: daysAgo(60),
    dueDate: daysAhead(45),
  },
  {
    key: 'weather',
    name: 'Weather Dashboard',
    description: 'A small dashboard that pulls a forecast API, caches responses and charts the next seven days.',
    color: '#D97706',
    status: 'Planning',
    startDate: daysAgo(10),
    dueDate: daysAhead(30),
  },
];

const TASKS = [
  {
    project: 'portfolio',
    title: 'Design hero section layout',
    description: 'Pick a type scale, set the grid and settle the headline treatment for desktop and mobile.',
    status: 'Done',
    priority: 'High',
    dueDate: daysAgo(5),
    completedAt: daysAgo(4),
    tags: ['frontend', 'design'],
  },
  {
    project: 'portfolio',
    title: 'Build responsive navigation',
    description: 'Sticky header with a mobile drawer, keyboard accessible and focus visible.',
    status: 'Done',
    priority: 'Medium',
    dueDate: daysAgo(2),
    completedAt: daysAgo(3),
    tags: ['frontend', 'accessibility'],
  },
  {
    project: 'portfolio',
    title: 'Add project case study pages',
    description: 'One route per case study with problem, approach and result sections plus screenshots.',
    status: 'In Progress',
    priority: 'High',
    dueDate: daysAhead(3),
    completedAt: null,
    tags: ['frontend', 'content'],
  },
  {
    project: 'portfolio',
    title: 'Write about page copy',
    description: 'Two short paragraphs, no buzzwords, plus a contact line.',
    status: 'In Review',
    priority: 'Low',
    dueDate: daysAhead(2),
    completedAt: null,
    tags: ['content'],
  },
  {
    project: 'portfolio',
    title: 'Optimise Lighthouse performance score',
    description: 'Target 95+ on mobile: compress images, preload the hero font, drop unused CSS.',
    status: 'To Do',
    priority: 'Medium',
    dueDate: daysAhead(9),
    completedAt: null,
    tags: ['performance'],
  },
  {
    project: 'shop',
    title: 'Set up Stripe test checkout',
    description: 'Test keys only, redirect flow, handle the cancelled-payment path.',
    status: 'In Progress',
    priority: 'Urgent',
    dueDate: daysAhead(1),
    completedAt: null,
    tags: ['backend', 'payments'],
  },
  {
    project: 'shop',
    title: 'Product listing API with pagination',
    description: 'GET /products with page, limit, category and price sort. Indexed on category and price.',
    status: 'Done',
    priority: 'High',
    dueDate: daysAgo(3),
    completedAt: daysAgo(2),
    tags: ['backend', 'api'],
  },
  {
    project: 'shop',
    title: 'Cart persistence with localStorage',
    description: 'Cart survives refresh, merges on login, clears on checkout.',
    status: 'Done',
    priority: 'Medium',
    dueDate: daysAgo(1),
    completedAt: daysAgo(1),
    tags: ['frontend', 'state'],
  },
  {
    project: 'shop',
    title: 'Fix mobile filter drawer bug',
    description: 'Drawer does not close when a filter is applied on iOS Safari.',
    status: 'To Do',
    priority: 'Urgent',
    dueDate: daysAgo(1),
    completedAt: null,
    tags: ['bug', 'frontend'],
  },
  {
    project: 'shop',
    title: 'Order confirmation emails',
    description: 'Plain-text and HTML template, queued after a successful payment.',
    status: 'To Do',
    priority: 'High',
    dueDate: daysAhead(7),
    completedAt: null,
    tags: ['backend'],
  },
  {
    project: 'shop',
    title: 'Admin inventory table',
    description: 'Sortable table with inline stock editing and a low-stock highlight.',
    status: 'In Review',
    priority: 'Medium',
    dueDate: daysAhead(4),
    completedAt: null,
    tags: ['frontend', 'admin'],
  },
  {
    project: 'weather',
    title: 'Choose weather data provider',
    description: 'Compare free tiers for call limits, forecast length and response shape.',
    status: 'Done',
    priority: 'Medium',
    dueDate: daysAgo(2),
    completedAt: new Date(now - 3 * 60 * 60 * 1000),
    tags: ['research'],
  },
  {
    project: 'weather',
    title: 'Build 7-day forecast chart',
    description: 'Line chart with min and max temperature, responsive and readable on small screens.',
    status: 'To Do',
    priority: 'Medium',
    dueDate: daysAhead(6),
    completedAt: null,
    tags: ['frontend', 'charts'],
  },
  {
    project: 'weather',
    title: 'Cache API responses for 10 minutes',
    description: 'In-memory cache with a TTL so the free tier is not burned by refreshes.',
    status: 'To Do',
    priority: 'Low',
    dueDate: daysAhead(12),
    completedAt: null,
    tags: ['backend', 'performance'],
  },
];

const ACTIVITY_SPEC = [
  { action: 'project.created', entityType: 'project', projectKey: 'weather', description: 'Project "Weather Dashboard" created', at: daysAgo(10) },
  { action: 'task.created', entityType: 'task', projectKey: 'shop', taskTitle: 'Order confirmation emails', description: 'Task "Order confirmation emails" created in "E-commerce Web Application"', at: daysAgo(6) },
  { action: 'task.completed', entityType: 'task', projectKey: 'portfolio', taskTitle: 'Design hero section layout', description: 'Task "Design hero section layout" completed', at: daysAgo(4) },
  { action: 'task.completed', entityType: 'task', projectKey: 'portfolio', taskTitle: 'Build responsive navigation', description: 'Task "Build responsive navigation" completed', at: daysAgo(3) },
  { action: 'task.completed', entityType: 'task', projectKey: 'shop', taskTitle: 'Product listing API with pagination', description: 'Task "Product listing API with pagination" completed', at: daysAgo(2) },
  { action: 'task.completed', entityType: 'task', projectKey: 'shop', taskTitle: 'Cart persistence with localStorage', description: 'Task "Cart persistence with localStorage" completed', at: daysAgo(1) },
  { action: 'project.updated', entityType: 'project', projectKey: 'shop', description: 'Project "E-commerce Web Application" updated', at: daysAgo(1) },
  { action: 'task.completed', entityType: 'task', projectKey: 'weather', taskTitle: 'Choose weather data provider', description: 'Task "Choose weather data provider" completed', at: new Date(now - 3 * 60 * 60 * 1000) },
];

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data with NODE_ENV=production');
  }

  await connectDB(env.mongoUri);

  let user = await User.findOne({ email: DEMO.email }).select('+password');

  if (user) {
    // Replace only this demo account's data so re-running cannot duplicate records.
    await Task.deleteMany({ owner: user._id });
    await Project.deleteMany({ owner: user._id });
    await Activity.deleteMany({ user: user._id });
    // eslint-disable-next-line no-console
    console.log('[seed] existing demo account found, its demo data was replaced');
  } else {
    user = await User.create(DEMO);
    // eslint-disable-next-line no-console
    console.log('[seed] demo account created');
  }

  const projectIdByKey = {};
  for (const definition of PROJECTS) {
    const { key, ...fields } = definition;
    const project = await Project.create({ ...fields, owner: user._id });
    projectIdByKey[key] = project._id;
  }

  const taskIdByTitle = {};
  for (const definition of TASKS) {
    const { project: projectKey, ...fields } = definition;
    const task = await Task.create({ ...fields, project: projectIdByKey[projectKey], owner: user._id });
    taskIdByTitle[task.title] = task._id;
  }

  for (const spec of ACTIVITY_SPEC) {
    const entityId = spec.entityType === 'project' ? projectIdByKey[spec.projectKey] : taskIdByTitle[spec.taskTitle];
    await Activity.create({
      user: user._id,
      action: spec.action,
      entityType: spec.entityType,
      entityId,
      description: spec.description,
      createdAt: spec.at,
    });
  }

  // eslint-disable-next-line no-console
  console.log(
    `[seed] done: ${PROJECTS.length} projects, ${TASKS.length} tasks, ${ACTIVITY_SPEC.length} activity records for ${DEMO.email}`
  );
  // eslint-disable-next-line no-console
  console.log(`[seed] sign in with ${DEMO.email} / ${DEMO.password}`);

  await disconnectDB();
}

seed().catch(async (err) => {
  // eslint-disable-next-line no-console
  console.error('[seed] failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
