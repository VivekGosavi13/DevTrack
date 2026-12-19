'use strict';

const { z } = require('zod');

const objectId = z
  .string({ required_error: 'is required' })
  .regex(/^[0-9a-fA-F]{24}$/, 'must be a valid MongoDB ObjectId');

/** Empty string / null -> null, anything else coerced to a Date. */
const optionalDate = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? null : value),
  z.coerce.date({ invalid_type_error: 'must be a valid date' }).nullable()
);

const paginationQuery = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};

const tags = z
  .array(z.string().trim().min(1, 'tags cannot be empty').max(30, 'each tag must be at most 30 characters'))
  .max(10, 'A task can have at most 10 tags')
  .optional();

module.exports = { objectId, optionalDate, paginationQuery, tags };
