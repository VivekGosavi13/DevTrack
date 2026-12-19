'use strict';

const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getProfile = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Profile retrieved', { user: req.user.toPublicJSON() }));

const updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;

  if (email && email !== req.user.email) {
    const taken = await User.findOne({ email, _id: { $ne: req.user._id } }).lean();
    if (taken) throw ApiError.conflict('An account with this email already exists', [{ field: 'email', message: 'Email is already registered' }]);
    req.user.email = email;
  }

  if (name !== undefined) req.user.name = name;

  await req.user.save();
  return sendSuccess(res, 200, 'Profile updated successfully', { user: req.user.toPublicJSON() });
});

module.exports = { getProfile, updateProfile };
