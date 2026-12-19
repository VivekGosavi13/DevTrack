'use strict';

const { z } = require('zod');
const { objectId, optionalDate, paginationQuery } = require('./common');
const { PROJECT_STATUSES } = require('../models/Project');

const name = z
  .string({ required_error: 'Project name is required' })
  .trim()
  .min(2, 'Project name must be at least 2 characters')
  .max(120, 'Project name must be at most 120 characters');

const description = z.string().trim().max(2000, 'Description must be at most 2000 characters').optional();

const color = z
  .string()
  .trim()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color must be a hex value such as #6366F1')
  .optional();

const status = z.enum(PROJECT_STATUSES, { errorMap: () => ({ message: `Status must be one of: ${PROJECT_STATUSES.join(', ')}` }) });

const createProjectSchema = z.object({
  name,
  description,
  color,
  status: status.optional(),
  startDate: optionalDate.optional(),
  dueDate: optionalDate.optional(),
});

const updateProjectSchema = z
  .object({
    name: name.optional(),
    description,
    color,
    status: status.optional(),
    startDate: optionalDate.optional(),
    dueDate: optionalDate.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

const listProjectsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: status.optional(),
  sort: z
    .enum(['name', '-name', 'createdAt', '-createdAt', 'progress', '-progress', 'dueDate', '-dueDate'])
    .optional(),
  includeArchived: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
  ...paginationQuery,
});

const projectIdParamSchema = z.object({ id: objectId });

module.exports = { createProjectSchema, updateProjectSchema, listProjectsQuerySchema, projectIdParamSchema };
