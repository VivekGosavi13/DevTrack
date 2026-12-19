'use strict';

const { z } = require('zod');
const { paginationQuery } = require('./common');

const listActivityQuerySchema = z.object({
  entityType: z.enum(['project', 'task']).optional(),
  ...paginationQuery,
});

const searchQuerySchema = z.object({
  q: z.string().trim().min(1, 'Enter something to search for').max(120),
});

module.exports = { listActivityQuerySchema, searchQuerySchema };
