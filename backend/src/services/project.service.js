'use strict';

const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const activityService = require('./activity.service');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');

const SORT_STAGES = {
  name: { name: 1 },
  '-name': { name: -1 },
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  progress: { progress: 1, name: 1 },
  '-progress': { progress: -1, name: 1 },
  dueDate: { dueDate: 1 },
  '-dueDate': { dueDate: -1 },
};

/** Turn an aggregation row into the API project shape. */
function shapeProject(doc) {
  const totalTasks = doc.stats?.total ?? 0;
  const completedTasks = doc.stats?.completed ?? 0;
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description || '',
    color: doc.color,
    status: doc.status,
    startDate: doc.startDate || null,
    dueDate: doc.dueDate || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    progress: doc.progress ?? (totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100)),
    taskCount: totalTasks,
    completedTaskCount: completedTasks,
  };
}

/** Reusable pipeline stages that attach task counts and progress to a project. */
function taskStatsStages() {
  return [
    {
      $lookup: {
        from: 'tasks',
        let: { projectId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$project', '$$projectId'] } } },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
            },
          },
        ],
        as: 'taskStats',
      },
    },
    {
      $addFields: {
        stats: { $ifNull: [{ $arrayElemAt: ['$taskStats', 0] }, { total: 0, completed: 0 }] },
      },
    },
    {
      $addFields: {
        progress: {
          $cond: [
            { $eq: ['$stats.total', 0] },
            0,
            { $round: [{ $multiply: [{ $divide: ['$stats.completed', '$stats.total'] }, 100] }, 0] },
          ],
        },
      },
    },
    { $project: { taskStats: 0 } },
  ];
}

function buildFilter(userId, { search, status, includeArchived }) {
  const filter = { owner: new mongoose.Types.ObjectId(String(userId)) };

  if (status) {
    filter.status = status;
  } else if (!includeArchived) {
    filter.status = { $ne: 'Archived' };
  }

  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }

  return filter;
}

async function createProject(userId, payload) {
  const project = await Project.create({ ...payload, owner: userId });
  await activityService.record({
    userId,
    action: 'project.created',
    entityType: 'project',
    entityId: project._id,
    description: `Project "${project.name}" created`,
  });
  return shapeProject(project.toObject());
}

async function listProjects(userId, query = {}) {
  const pagination = getPagination(query);
  const filter = buildFilter(userId, query);
  const sortStage = SORT_STAGES[query.sort] || SORT_STAGES['-createdAt'];

  const [rows, total] = await Promise.all([
    Project.aggregate([
      { $match: filter },
      ...taskStatsStages(),
      { $sort: sortStage },
      { $skip: pagination.skip },
      { $limit: pagination.limit },
    ]),
    Project.countDocuments(filter),
  ]);

  return {
    items: rows.map(shapeProject),
    meta: buildMeta({ page: pagination.page, limit: pagination.limit, total }),
  };
}

/** Load one project that belongs to the user, or throw 404. */
async function findOwnedProject(userId, projectId) {
  const project = await Project.findOne({ _id: projectId, owner: userId });
  if (!project) throw ApiError.notFound('Project not found');
  return project;
}

async function getProjectDetail(userId, projectId) {
  const [row] = await Project.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(String(projectId)), owner: new mongoose.Types.ObjectId(String(userId)) } },
    ...taskStatsStages(),
    {
      $lookup: {
        from: 'tasks',
        let: { projectId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$project', '$$projectId'] } } },
          {
            $group: {
              _id: null,
              pending: { $sum: { $cond: [{ $eq: ['$status', 'To Do'] }, 1, 0] } },
              inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
              inReview: { $sum: { $cond: [{ $eq: ['$status', 'In Review'] }, 1, 0] } },
              overdue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$status', 'Done'] },
                        { $ne: [{ $ifNull: ['$dueDate', null] }, null] },
                        { $lt: ['$dueDate', new Date()] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        as: 'statusCounts',
      },
    },
    {
      $addFields: {
        counts: { $ifNull: [{ $arrayElemAt: ['$statusCounts', 0] }, { pending: 0, inProgress: 0, inReview: 0, overdue: 0 }] },
      },
    },
    { $project: { statusCounts: 0 } },
  ]);

  if (!row) throw ApiError.notFound('Project not found');

  const project = shapeProject(row);
  return {
    ...project,
    counts: {
      pending: row.counts?.pending ?? 0,
      inProgress: row.counts?.inProgress ?? 0,
      inReview: row.counts?.inReview ?? 0,
      overdue: row.counts?.overdue ?? 0,
    },
  };
}

async function updateProject(userId, projectId, payload) {
  const project = await findOwnedProject(userId, projectId);

  const wasArchived = project.status === 'Archived';
  Object.assign(project, payload);
  await project.save();

  const becameArchived = project.status === 'Archived';

  let action = 'project.updated';
  if (!wasArchived && becameArchived) action = 'project.archived';
  if (wasArchived && !becameArchived) action = 'project.restored';

  await activityService.record({
    userId,
    action,
    entityType: 'project',
    entityId: project._id,
    description:
      action === 'project.archived'
        ? `Project "${project.name}" archived`
        : action === 'project.restored'
          ? `Project "${project.name}" restored`
          : `Project "${project.name}" updated`,
  });

  return getProjectDetail(userId, projectId);
}

/**
 * Deletion policy: deleting a project also deletes every task inside it so no
 * task can point at a project that no longer exists.
 *
 * MongoDB transactions need a replica set, and the default local install is a
 * standalone server, so the cascade runs as two ordered operations: tasks are
 * removed first, then the project. If the process dies between them the tasks
 * are already gone (the safer failure direction) and the project can simply be
 * deleted again. Documented in docs/ARCHITECTURE.md.
 */
async function deleteProject(userId, projectId) {
  const project = await findOwnedProject(userId, projectId);

  const { deletedCount } = await Task.deleteMany({ project: project._id, owner: userId });
  await Project.deleteOne({ _id: project._id, owner: userId });

  await activityService.record({
    userId,
    action: 'project.deleted',
    entityType: 'project',
    entityId: project._id,
    description: `Project "${project.name}" deleted with ${deletedCount} task${deletedCount === 1 ? '' : 's'}`,
  });

  return { id: project._id.toString(), deletedTaskCount: deletedCount };
}

async function setArchived(userId, projectId, archived) {
  const project = await findOwnedProject(userId, projectId);
  const nextStatus = archived ? 'Archived' : 'Active';

  if (project.status === nextStatus) {
    return getProjectDetail(userId, projectId);
  }

  project.status = nextStatus;
  await project.save();

  await activityService.record({
    userId,
    action: archived ? 'project.archived' : 'project.restored',
    entityType: 'project',
    entityId: project._id,
    description: `Project "${project.name}" ${archived ? 'archived' : 'restored'}`,
  });

  return getProjectDetail(userId, projectId);
}

/** Small list used by project/task selectors in the UI. */
async function listProjectOptions(userId) {
  const projects = await Project.find({ owner: userId, status: { $ne: 'Archived' } })
    .select('_id name color status')
    .sort({ name: 1 })
    .lean();
  return projects.map((p) => ({ id: p._id.toString(), name: p.name, color: p.color, status: p.status }));
}

module.exports = {
  createProject,
  listProjects,
  getProjectDetail,
  updateProject,
  deleteProject,
  setArchived,
  findOwnedProject,
  listProjectOptions,
  shapeProject,
};
