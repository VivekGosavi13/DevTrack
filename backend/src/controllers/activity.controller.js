'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendPaginated } = require('../utils/apiResponse');
const activityService = require('../services/activity.service');

const listActivity = asyncHandler(async (req, res) => {
  const { items, meta } = await activityService.list(req.userId, req.query);
  return sendPaginated(res, 'Activity retrieved', items, meta);
});

module.exports = { listActivity };
