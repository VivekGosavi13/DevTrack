'use strict';

const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const skipInTest = () => env.isTest;

/** Tight limit on credential endpoints to blunt password guessing. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: { success: false, message: 'Too many attempts, please try again in a few minutes', errors: [] },
});

/** Broad protection for the rest of the API. */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: { success: false, message: 'Too many requests, please slow down', errors: [] },
});

module.exports = { authLimiter, apiLimiter };
