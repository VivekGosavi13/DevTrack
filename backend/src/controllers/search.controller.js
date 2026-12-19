'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const searchService = require('../services/search.service');

const search = asyncHandler(async (req, res) => {
  const results = await searchService.search(req.userId, req.query.q);
  return sendSuccess(res, 200, 'Search results', results);
});

module.exports = { search };
