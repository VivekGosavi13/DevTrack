'use strict';

const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

/**
 * Connect to MongoDB. Resolves with the connection, rejects on failure so the
 * caller can exit with a readable message instead of an unhandled rejection.
 */
async function connectDB(uri) {
  if (!uri) throw new Error('connectDB called without a MongoDB URI');

  mongoose.connection.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error('[mongo] connection error:', err.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    autoIndex: process.env.NODE_ENV !== 'production',
  });

  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
