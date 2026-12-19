'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../utils/apiResponse');
const projectService = require('../services/project.service');

const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.userId, req.body);
  return sendSuccess(res, 201, 'Project created successfully', { project });
});

const listProjects = asyncHandler(async (req, res) => {
  const { items, meta } = await projectService.listProjects(req.userId, req.query);
  return sendPaginated(res, 'Projects retrieved', items, meta);
});

const getProject = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectDetail(req.userId, req.params.id);
  return sendSuccess(res, 200, 'Project retrieved', { project });
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(req.userId, req.params.id, req.body);
  return sendSuccess(res, 200, 'Project updated successfully', { project });
});

const deleteProject = asyncHandler(async (req, res) => {
  const result = await projectService.deleteProject(req.userId, req.params.id);
  return sendSuccess(res, 200, 'Project deleted successfully', result);
});

const archiveProject = asyncHandler(async (req, res) => {
  const project = await projectService.setArchived(req.userId, req.params.id, true);
  return sendSuccess(res, 200, 'Project archived', { project });
});

const restoreProject = asyncHandler(async (req, res) => {
  const project = await projectService.setArchived(req.userId, req.params.id, false);
  return sendSuccess(res, 200, 'Project restored', { project });
});

const listOptions = asyncHandler(async (req, res) => {
  const projects = await projectService.listProjectOptions(req.userId);
  return sendSuccess(res, 200, 'Project options retrieved', { projects });
});

module.exports = { createProject, listProjects, getProject, updateProject, deleteProject, archiveProject, restoreProject, listOptions };
