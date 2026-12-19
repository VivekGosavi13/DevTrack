'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboard.service');

const getStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getStats(req.userId);
  return sendSuccess(res, 200, 'Dashboard statistics retrieved', { stats });
});

const getChart = asyncHandler(async (req, res) => {
  const days = Math.min(30, Math.max(7, Number.parseInt(req.query.days, 10) || 7));
  const chart = await dashboardService.getCompletionChart(req.userId, days);
  return sendSuccess(res, 200, 'Completion chart retrieved', { chart });
});

const getProjectProgress = asyncHandler(async (req, res) => {
  const progress = await dashboardService.getProjectProgress(req.userId, 5);
  return sendSuccess(res, 200, 'Project progress retrieved', progress);
});

const getUpcomingTasks = asyncHandler(async (req, res) => {
  const tasks = await dashboardService.getUpcomingTasks(req.userId, 5);
  return sendSuccess(res, 200, 'Upcoming tasks retrieved', { tasks });
});

const getActivity = asyncHandler(async (req, res) => {
  const activity = await dashboardService.getRecentActivity(req.userId, 8);
  return sendSuccess(res, 200, 'Recent activity retrieved', { activity });
});

module.exports = { getStats, getChart, getProjectProgress, getUpcomingTasks, getActivity };
