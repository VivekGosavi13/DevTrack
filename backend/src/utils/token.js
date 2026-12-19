'use strict';

const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

/**
 * Sign a session token for a user. The payload carries the user's current
 * tokenVersion as `tv`, which requireAuth compares on every request so a
 * password change can invalidate tokens issued before it.
 */
function signToken(user) {
  const isDocument = user !== null && typeof user === 'object';
  const userId = isDocument ? user._id ?? user.id : user;
  const tokenVersion = isDocument ? user.tokenVersion ?? 0 : 0;

  return jwt.sign({ sub: String(userId), tv: tokenVersion }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, cookieOptions());
}

function clearAuthCookie(res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(env.cookieName, options);
}

module.exports = { signToken, verifyToken, setAuthCookie, clearAuthCookie, cookieOptions };
