'use strict';

const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const activityService = require('./activity.service');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');

const FAR_FUTURE = new Date('9999-12-31T00:00:00.000Z');

const SORT_STAGES = {
  dueDate: { dueDateSort: 1, createdAt: -1 },
  '-dueDate': { dueDateSort: -1, createdAt: -1 },
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  title: { title: 1 },
  '-title': { title: -1 },
  priority: { priorityRank: 1, createdAt: -1 },
  '-priority': { priorityRank: -1, createdAt: -1 },
};

const PRIORITY_RANK = { Low: 1, Medium: 2, High: 3, Urgent: 4 };

function shapeTask(doc, now = new Date()) {
  const projectDoc = doc.projectDoc || null;
  const dueDate = doc.dueDate || null;
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description || '',
    status: doc.status,
    priority: doc.priority,
    dueDate,
    tags: doc.tags || [],
    completedAt: doc.completedAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    isOverdue: Boolean(dueDate && doc.status !== 'Done' && new Date(dueDate) < now),
    project: projectDoc
      ? {
          id: projectDoc._id.toString(),
          name: projectDoc.name,
          color: projectDoc.color,
          status: projectDoc.status,
        }
      : null,
  };
}

function buildFilter(userId, query = {}) {
  const filter = { owner: new mongoose.Types.ObjectId(String(userId)) };
  const now = new Date();

  if (query.project) filter.project = new mongoose.Types.ObjectId(String(query.project));
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.tag) filter.tags = query.tag;

  if (query.overdue) {
    filter.status = { $ne: 'Done' };
    filter.dueDate = { $ne: null, $lt: now };
  }

  const dueRange = {};
  if (query.dueFrom) {
    const from = new Date(query.dueFrom);
    if (!Number.isNaN(from.getTime())) dueRange.$gte = from;
  }
  if (query.dueTo) {
    const to = new Date(query.dueTo);
    if (!Number.isNaN(to.getTime())) {
      // A date-only bound means "through the end of that day".
      if (/^\d{4}-\d{2}-\d{2}$/.test(query.dueTo)) to.setHours(23, 59, 59, 999);
      dueRange.$lte = to;
    }
  }
  if (Object.keys(dueRange).length) {
    filter.dueDate = { ...(filter.dueDate || {}), ...dueRange };
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { tags: rx }];
  }

  return filter;
}

async function listTasks(userId, query = {}) {
  const pagination = getPagination(query);
  const filter = buildFilter(userId, query);
  const sortStage = SORT_STAGES[query.sort] || SORT_STAGES['-createdAt'];

  const [rows, total] = await Promise.all([
    Task.aggregate([
      { $match: filter },
      { $addFields: { dueDateSort: { $ifNull: ['$dueDate', FAR_FUTURE] } } },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'Urgent'] }, then: 4 },
                { case: { $eq: ['$priority', 'High'] }, then: 3 },
                { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
                { case: { $eq: ['$priority', 'Low'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: sortStage },
      { $skip: pagination.skip },
      { $limit: pagination.limit },
      { $lookup: { from: 'projects', localField: 'project', foreignField: '_id', as: 'projectDoc' } },
      { $addFields: { projectDoc: { $arrayElemAt: ['$projectDoc', 0] } } },
    ]),
    Task.countDocuments(filter),
  ]);

  const now = new Date();
  return {
    items: rows.map((row) => shapeTask(row, now)),
    meta: buildMeta({ page: pagination.page, limit: pagination.limit, total }),
  };
}

async function findOwnedTask(userId, taskId) {
  const task = await Task.findOne({ _id: taskId, owner: userId }).populate('project', 'name color status');
  if (!task) throw ApiError.notFound('Task not found');
  return task;
}

function toDoc(task) {
  const doc = task.toObject();
  doc.projectDoc = doc.project && doc.project.name ? doc.project : null;
  return doc;
}

async function getTask(userId, taskId) {
  const task = await findOwnedTask(userId, taskId);
  return shapeTask(toDoc(task));
}

/** Confirms the project exists and belongs to the user. */
async function assertOwnedProject(userId, projectId) {
  const project = await Project.findOne({ _id: projectId, owner: userId }).select('_id name status').lean();
  if (!project) throw ApiError.notFound('Project not found');
  return project;
}

async function createTask(userId, payload) {
  const project = await assertOwnedProject(userId, payload.project);

  const task = await Task.create({
    ...payload,
    owner: userId,
    completedAt: payload.status === 'Done' ? new Date() : null,
  });

  await activityService.record({
    userId,
    action: 'task.created',
    entityType: 'task',
    entityId: task._id,
    description: `Task "${task.title}" created in "${project.name}"`,
  });

  const created = await findOwnedTask(userId, task._id);
  return shapeTask(toDoc(created));
}

async function updateTask(userId, taskId, payload) {
  const task = await findOwnedTask(userId, taskId);
  const previousStatus = task.status;
  const previousProjectId = task.project?._id?.toString() || task.project?.toString();

  if (payload.project && payload.project !== previousProjectId) {
    await assertOwnedProject(userId, payload.project);
  }

  Object.assign(task, payload);

  if (payload.status && payload.status !== previousStatus) {
    task.completedAt = payload.status === 'Done' ? new Date() : null;
  }

  await task.save();

  const becameDone = previousStatus !== 'Done' && task.status === 'Done';
  const reopened = previousStatus === 'Done' && task.status !== 'Done';

  await activityService.record({
    userId,
    action: becameDone ? 'task.completed' : reopened ? 'task.reopened' : 'task.updated',
    entityType: 'task',
    entityId: task._id,
    description: becameDone
      ? `Task "${task.title}" completed`
      : reopened
        ? `Task "${task.title}" moved back to ${task.status}`
        : `Task "${task.title}" updated`,
  });

  const updated = await findOwnedTask(userId, taskId);
  return shapeTask(toDoc(updated));
}

async function updateTaskStatus(userId, taskId, status) {
  const task = await findOwnedTask(userId, taskId);
  if (task.status === status) return shapeTask(toDoc(task));

  const previousStatus = task.status;
  task.status = status;
  task.completedAt = status === 'Done' ? new Date() : null;
  await task.save();

  await activityService.record({
    userId,
    action: status === 'Done' ? 'task.completed' : previousStatus === 'Done' ? 'task.reopened' : 'task.updated',
    entityType: 'task',
    entityId: task._id,
    description:
      status === 'Done'
        ? `Task "${task.title}" completed`
        : `Task "${task.title}" moved from ${previousStatus} to ${status}`,
  });

  const updated = await findOwnedTask(userId, taskId);
  return shapeTask(toDoc(updated));
}

async function deleteTask(userId, taskId) {
  const task = await findOwnedTask(userId, taskId);
  await Task.deleteOne({ _id: task._id, owner: userId });

  await activityService.record({
    userId,
    action: 'task.deleted',
    entityType: 'task',
    entityId: task._id,
    description: `Task "${task.title}" deleted`,
  });

  return { id: task._id.toString() };
}

module.exports = { listTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask, shapeTask, buildFilter };
