'use strict';

const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');
const activityService = require('./activity.service');

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toDateKey(date) {
  const d = new Date(date);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

/**
 * `$dateToString` groups in UTC unless it is given a timezone, while the day
 * keys above come from the server's local calendar. Bucketing both ways put a
 * completion made just after local midnight into the previous bar (and made
 * the chart test fail whenever the local date differed from the UTC date), so
 * the aggregation is given the host's current offset instead.
 */
function localOffset(date = new Date()) {
  const minutes = -date.getTimezoneOffset();
  const sign = minutes >= 0 ? '+' : '-';
  const absolute = Math.abs(minutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, '0');
  const mins = String(absolute % 60).padStart(2, '0');
  return `${sign}${hours}:${mins}`;
}

/** Ids of the user's archived projects, which are left out of dashboard numbers. */
function archivedProjectIds(owner) {
  return Project.distinct('_id', { owner, status: 'Archived' });
}

/** The ten headline numbers, all computed from the database for this user. */
async function getStats(userId) {
  const owner = new mongoose.Types.ObjectId(String(userId));
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * DAY_MS);

  const archived = await archivedProjectIds(owner);

  const [projectRows, taskRows] = await Promise.all([
    Project.aggregate([{ $match: { owner } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([
      // Archived projects and their tasks are excluded from every number, so
      // the statistics never disagree with each other (0 projects, N tasks).
      { $match: { owner, project: { $nin: archived } } },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          overdue: [{ $match: { status: { $ne: 'Done' }, dueDate: { $ne: null, $lt: now } } }, { $count: 'count' }],
          upcoming: [
            { $match: { status: { $ne: 'Done' }, dueDate: { $ne: null, $gte: now, $lte: inSevenDays } } },
            { $count: 'count' },
          ],
        },
      },
    ]),
  ]);

  const projectByStatus = Object.fromEntries(projectRows.map((row) => [row._id, row.count]));
  const taskFacet = taskRows[0] || { byStatus: [], overdue: [], upcoming: [] };
  const taskByStatus = Object.fromEntries(taskFacet.byStatus.map((row) => [row._id, row.count]));

  const totalProjects = Object.entries(projectByStatus)
    .filter(([status]) => status !== 'Archived')
    .reduce((sum, [, count]) => sum + count, 0);

  return {
    totalProjects,
    activeProjects: projectByStatus.Active || 0,
    completedProjects: projectByStatus.Completed || 0,
    totalTasks: Object.values(taskByStatus).reduce((sum, count) => sum + count, 0),
    pendingTasks: taskByStatus['To Do'] || 0,
    inProgressTasks: taskByStatus['In Progress'] || 0,
    reviewTasks: taskByStatus['In Review'] || 0,
    completedTasks: taskByStatus.Done || 0,
    overdueTasks: taskFacet.overdue[0]?.count || 0,
    upcomingDeadlines: taskFacet.upcoming[0]?.count || 0,
  };
}

/** Completed tasks per day for the last `days` days, zero-filled. */
async function getCompletionChart(userId, days = 7) {
  const owner = new mongoose.Types.ObjectId(String(userId));
  const today = startOfDay(new Date());
  const from = new Date(today.getTime() - (days - 1) * DAY_MS);

  const archived = await archivedProjectIds(owner);
  const rows = await Task.aggregate([
    { $match: { owner, project: { $nin: archived }, status: 'Done', completedAt: { $ne: null, $gte: from } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: localOffset() } },
        count: { $sum: 1 },
      },
    },
  ]);

  const counts = Object.fromEntries(rows.map((row) => [row._id, row.count]));

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(from.getTime() + index * DAY_MS);
    const key = toDateKey(date);
    return {
      date: key,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      completed: counts[key] || 0,
    };
  });
}

/** Progress for each live project, newest first. */
async function getProjectProgress(userId, limit = 5) {
  const owner = new mongoose.Types.ObjectId(String(userId));

  const rows = await Project.aggregate([
    { $match: { owner, status: { $ne: 'Archived' } } },
    {
      $lookup: {
        from: 'tasks',
        let: { projectId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$project', '$$projectId'] } } },
          { $group: { _id: null, total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } } } },
        ],
        as: 'stats',
      },
    },
    { $addFields: { stats: { $ifNull: [{ $arrayElemAt: ['$stats', 0] }, { total: 0, completed: 0 }] } } },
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
    { $sort: { createdAt: -1 } },
    { $limit: limit },
  ]);

  const total = await Project.countDocuments({ owner, status: { $ne: 'Archived' } });

  return {
    items: rows.map((row) => ({
      id: row._id.toString(),
      name: row.name,
      color: row.color,
      status: row.status,
      progress: row.progress,
      taskCount: row.stats.total,
      completedTaskCount: row.stats.completed,
    })),
    total,
  };
}

async function getUpcomingTasks(userId, limit = 5) {
  const owner = new mongoose.Types.ObjectId(String(userId));
  const now = new Date();

  const archived = await archivedProjectIds(owner);

  const rows = await Task.aggregate([
    { $match: { owner, project: { $nin: archived }, status: { $ne: 'Done' }, dueDate: { $ne: null, $gte: now } } },
    { $sort: { dueDate: 1 } },
    { $limit: limit },
    { $lookup: { from: 'projects', localField: 'project', foreignField: '_id', as: 'projectDoc' } },
    { $addFields: { projectDoc: { $arrayElemAt: ['$projectDoc', 0] } } },
  ]);

  return rows.map((row) => ({
    id: row._id.toString(),
    title: row.title,
    status: row.status,
    priority: row.priority,
    dueDate: row.dueDate,
    project: row.projectDoc ? { id: row.projectDoc._id.toString(), name: row.projectDoc.name, color: row.projectDoc.color } : null,
  }));
}

async function getRecentActivity(userId, limit = 8) {
  const { items } = await activityService.list(userId, { page: 1, limit });
  return items;
}

module.exports = { getStats, getCompletionChart, getProjectProgress, getUpcomingTasks, getRecentActivity };
