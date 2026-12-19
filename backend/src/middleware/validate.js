'use strict';

const ApiError = require('../utils/ApiError');

/**
 * Validate request parts against Zod schemas.
 * Usage: validate({ body: schema, query: schema, params: schema })
 * Parsed values replace the originals so controllers see coerced types.
 */
function validate(schemas) {
  return function validateRequest(req, res, next) {
    const errors = [];

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      } else if (part === 'query') {
        // Express 5 exposes req.query as a getter; assign explicitly on the request object.
        Object.defineProperty(req, 'query', { value: result.data, writable: true, configurable: true });
      } else {
        req[part] = result.data;
      }
    }

    if (errors.length) {
      return next(ApiError.badRequest('Validation failed', errors));
    }
    return next();
  };
}

module.exports = validate;
