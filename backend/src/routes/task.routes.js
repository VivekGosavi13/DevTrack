'use strict';

const express = require('express');
const controller = require('../controllers/task.controller');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const {
  createTaskSchema,
  updateTaskSchema,
  updateStatusSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
} = require('../validators/task.validator');

const router = express.Router();

router.use(requireAuth);

router.post('/', validate({ body: createTaskSchema }), controller.createTask);
router.get('/', validate({ query: listTasksQuerySchema }), controller.listTasks);
router.get('/:id', validate({ params: taskIdParamSchema }), controller.getTask);
router.put('/:id', validate({ params: taskIdParamSchema, body: updateTaskSchema }), controller.updateTask);
router.patch('/:id/status', validate({ params: taskIdParamSchema, body: updateStatusSchema }), controller.updateTaskStatus);
router.delete('/:id', validate({ params: taskIdParamSchema }), controller.deleteTask);

module.exports = router;
