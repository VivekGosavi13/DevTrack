'use strict';

const createApp = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { env, validateEnv } = require('./config/env');

async function start() {
  try {
    validateEnv();
    await connectDB(env.mongoUri);
    // eslint-disable-next-line no-console
    console.log('[mongo] connected');

    const app = createApp();
    const server = app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`[api] DevTrack API listening on http://localhost:${env.port} (${env.nodeEnv})`);
      // eslint-disable-next-line no-console
      console.log(`[api] accepting requests from ${env.clientUrl}`);
    });

    const shutdown = async (signal) => {
      // eslint-disable-next-line no-console
      console.log(`\n[api] ${signal} received, shutting down`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[api] failed to start:', err.message);
    process.exit(1);
  }
}

start();
