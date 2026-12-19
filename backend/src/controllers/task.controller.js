'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../utils/apiResponse');
const taskService = require('../services/task.service');

const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.userId, req.body);
  return sendSuccess(res, 201, 'Task created successfully', { task });
});

const listTasks = asyncHandler(async (req, res) => {
  const { items, meta } = await taskService.listTasks(req.userId, req.query);
  return sendPaginated(res, 'Tasks retrieved', items, meta);
});

const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTask(req.userId, req.params.id);
  return sendSuccess(res, 200, 'Task retrieved', { task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.userId, req.params.id, req.body);
  return sendSuccess(res, 200, 'Task updated successfully', { task });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTaskStatus(req.userId, req.params.id, req.body.status);
  return sendSuccess(res, 200, 'Task status updated', { task });
});

const deleteTask = asyncHandler(async (req, res) => {
  const result = await taskService.deleteTask(req.userId, req.params.id);
  return sendSuccess(res, 200, 'Task deleted successfully', result);
});

module.exports = { createTask, listTasks, getTask, updateTask, updateTaskStatus, deleteTask };
