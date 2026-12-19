'use strict';

const mongoose = require('mongoose');
const ApiError = require('./ApiError');

/** Validate a route/body id and return a clean message instead of a cast error. */
function assertObjectId(id, label = 'id') {
  if (!mongoose.Types.ObjectId.isValid(String(id))) {
    throw ApiError.badRequest(`Invalid ${label}`, [{ field: label, message: `${label} must be a valid MongoDB ObjectId` }]);
  }
  return new mongoose.Types.ObjectId(String(id));
}

function isObjectId(value) {
  return mongoose.Types.ObjectId.isValid(String(value));
}

module.exports = { assertObjectId, isObjectId };
