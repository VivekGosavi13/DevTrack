'use strict';

const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/token');

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email }).lean();
  if (existing) throw ApiError.conflict('An account with this email already exists', [{ field: 'email', message: 'Email is already registered' }]);

  const user = await User.create({ name, email, password });
  setAuthCookie(res, signToken(user));

  return sendSuccess(res, 201, 'Account created successfully', { user: user.toPublicJSON() });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const matches = await user.comparePassword(password);
  if (!matches) throw ApiError.unauthorized('Invalid email or password');

  setAuthCookie(res, signToken(user));
  return sendSuccess(res, 200, 'Signed in successfully', { user: user.toPublicJSON() });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, 200, 'Signed out successfully', {});
});

const me = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Current user', { user: req.user.toPublicJSON() }));

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.userId).select('+password');
  if (!user) throw ApiError.unauthorized('This account no longer exists');

  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw ApiError.badRequest('Current password is incorrect', [{ field: 'currentPassword', message: 'Current password is incorrect' }]);

  user.password = newPassword;
  // Invalidate every session issued with the old password, then re-sign this
  // one with the new version so the current device stays signed in.
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  setAuthCookie(res, signToken(user));
  return sendSuccess(res, 200, 'Password updated successfully', {});
});

module.exports = { register, login, logout, me, changePassword };
