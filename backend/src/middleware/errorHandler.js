'use strict';

const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');

/** 404 for any unmatched route. */
function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

/* eslint-disable no-unused-vars */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Mongoose: bad ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
    errors = [{ field: err.path, message: `"${err.value}" is not a valid ${err.path}` }];
  }

  // Mongoose: schema validation
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Mongo: duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = field === 'email' ? 'An account with this email already exists' : `A record with this ${field} already exists`;
    errors = [{ field, message }];
  }

  // Body parser: malformed JSON
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }

  if (statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
    if (env.isProduction) message = 'Something went wrong';
  }

  const body = { success: false, message, errors };
  if (!env.isProduction && statusCode >= 500) body.stack = err.stack;

  return res.status(statusCode).json(body);
}
/* eslint-enable no-unused-vars */

module.exports = { errorHandler, notFound };
