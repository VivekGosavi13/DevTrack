'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isTest = process.env.NODE_ENV === 'test';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest,
  isProduction: process.env.NODE_ENV === 'production',
  port: Number.parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGODB_URI || (isTest ? 'mongodb://127.0.0.1:27017/devtrack_test' : ''),
  jwtSecret: process.env.JWT_SECRET || (isTest ? 'devtrack-test-secret-do-not-use-in-production' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  cookieName: process.env.COOKIE_NAME || 'devtrack_token',
};

const PLACEHOLDER_SECRET = 'replace_with_secure_random_secret';

/**
 * Fail fast on startup when a required variable is missing or still the
 * example placeholder. Skipped in tests, which inject their own values.
 */
function validateEnv() {
  if (isTest) return;

  const problems = [];
  if (!env.mongoUri) problems.push('MONGODB_URI is not set');
  if (!env.jwtSecret) problems.push('JWT_SECRET is not set');
  if (env.jwtSecret === PLACEHOLDER_SECRET) {
    problems.push('JWT_SECRET is still the example value - generate a real secret');
  }
  if (env.jwtSecret && env.jwtSecret.length < 32) {
    problems.push('JWT_SECRET is shorter than 32 characters');
  }
  if (!Number.isInteger(env.port) || env.port <= 0) {
    problems.push('PORT must be a positive integer');
  }

  if (problems.length) {
    throw new Error(`Invalid environment configuration:\n  - ${problems.join('\n  - ')}\nSee backend/.env.example.`);
  }
}

module.exports = { env, validateEnv, PLACEHOLDER_SECRET };
