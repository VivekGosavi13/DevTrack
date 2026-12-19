'use strict';

const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');
const { env } = require('../config/env');

function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) return req.cookies[env.cookieName];
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/**
 * Require a valid session. Accepts the HttpOnly cookie (default) or an
 * Authorization: Bearer token (used by the API docs and automated tests).
 */
const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized('Authentication required');

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw ApiError.unauthorized('Your session has expired, please sign in again');
    throw ApiError.unauthorized('Invalid session, please sign in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('This account no longer exists');

  // A password change bumps tokenVersion, so every token minted before it is
  // rejected here. Tokens issued before this field existed carry no `tv` and
  // are treated as version 0.
  if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
    throw ApiError.unauthorized('Your session is no longer valid, please sign in again');
  }

  req.user = user;
  req.userId = user._id;
  return next();
});

module.exports = { requireAuth, extractToken };
