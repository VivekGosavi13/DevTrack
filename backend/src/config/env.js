'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isTest = process.env.NODE_ENV === 'test';

const COOKIE_SAME_SITE_VALUES = ['lax', 'strict', 'none'];

/**
 * TRUST_PROXY: leave it unset when the API is reached directly, so the client
 * cannot pick its own address through X-Forwarded-For and walk around the rate
 * limiter. Set it to the number of proxies in front of the API (1 behind a
 * single reverse proxy) when there is one.
 */
function parseTrustProxy(value) {
  if (value === undefined || value === '') return false;
  const normalised = String(value).trim().toLowerCase();
  if (normalised === 'false' || normalised === '0') return false;
  if (normalised === 'true') return 1;
  return /^\d+$/.test(normalised) && Number(normalised) > 0 ? Number(normalised) : false;
}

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
  // 'lax' keeps the session cookie off cross-site form posts. Only switch to
  // 'none' when the frontend really is served from another site, because it
  // reopens cross-site request forgery against the cookie-authenticated API.
  cookieSameSite: String(process.env.COOKIE_SAME_SITE || 'lax').trim().toLowerCase(),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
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
  if (!COOKIE_SAME_SITE_VALUES.includes(env.cookieSameSite)) {
    problems.push(`COOKIE_SAME_SITE must be one of: ${COOKIE_SAME_SITE_VALUES.join(', ')}`);
  }
  if (env.cookieSameSite === 'none' && !env.isProduction) {
    problems.push('COOKIE_SAME_SITE=none requires NODE_ENV=production, because the cookie is only marked Secure there');
  }
  const rawTrustProxy = String(process.env.TRUST_PROXY ?? '').trim().toLowerCase();
  if (rawTrustProxy && !['false', '0', 'true'].includes(rawTrustProxy) && env.trustProxy === false) {
    problems.push('TRUST_PROXY must be false, true, or the number of proxies in front of the API');
  }

  if (problems.length) {
    throw new Error(`Invalid environment configuration:\n  - ${problems.join('\n  - ')}\nSee backend/.env.example.`);
  }
}

module.exports = { env, validateEnv, PLACEHOLDER_SECRET, COOKIE_SAME_SITE_VALUES };
