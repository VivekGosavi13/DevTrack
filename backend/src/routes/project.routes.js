'use strict';

const express = require('express');
const controller = require('../controllers/project.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const {
  createProjectSchema,
  updateProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
} = require('../validators/project.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/options', controller.listOptions);
router.post('/', validate({ body: createProjectSchema }), controller.createProject);
router.get('/', validate({ query: listProjectsQuerySchema }), controller.listProjects);
router.get('/:id', validate({ params: projectIdParamSchema }), controller.getProject);
router.put('/:id', validate({ params: projectIdParamSchema, body: updateProjectSchema }), controller.updateProject);
router.delete('/:id', validate({ params: projectIdParamSchema }), controller.deleteProject);
router.patch('/:id/archive', validate({ params: projectIdParamSchema }), controller.archiveProject);
router.patch('/:id/restore', validate({ params: projectIdParamSchema }), controller.restoreProject);

module.exports = router;
