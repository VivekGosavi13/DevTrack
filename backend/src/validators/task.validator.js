'use strict';

const { z } = require('zod');
const { objectId, optionalDate, paginationQuery, tags } = require('./common');
const { TASK_STATUSES, TASK_PRIORITIES } = require('../models/Task');

const title = z
  .string({ required_error: 'Task title is required' })
  .trim()
  .min(2, 'Task title must be at least 2 characters')
  .max(160, 'Task title must be at most 160 characters');

const description = z.string().trim().max(4000, 'Description must be at most 4000 characters').optional();

const status = z.enum(TASK_STATUSES, { errorMap: () => ({ message: `Status must be one of: ${TASK_STATUSES.join(', ')}` }) });
const priority = z.enum(TASK_PRIORITIES, { errorMap: () => ({ message: `Priority must be one of: ${TASK_PRIORITIES.join(', ')}` }) });

const createTaskSchema = z.object({
  title,
  description,
  project: objectId,
  status: status.optional(),
  priority: priority.optional(),
  dueDate: optionalDate.optional(),
  tags,
});

const updateTaskSchema = z
  .object({
    title: title.optional(),
    description,
    project: objectId.optional(),
    status: status.optional(),
    priority: priority.optional(),
    dueDate: optionalDate.optional(),
    tags,
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

const updateStatusSchema = z.object({ status });

const listTasksQuerySchema = z.object({
  search: z.string().trim().max(160).optional(),
  project: objectId.optional(),
  status: status.optional(),
  priority: priority.optional(),
  overdue: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
  dueFrom: z.string().optional(),
  dueTo: z.string().optional(),
  tag: z.string().trim().max(30).optional(),
  sort: z
    .enum(['dueDate', '-dueDate', 'createdAt', '-createdAt', 'title', '-title', 'priority', '-priority'])
    .optional(),
  ...paginationQuery,
});

const taskIdParamSchema = z.object({ id: objectId });

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  updateStatusSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
};
