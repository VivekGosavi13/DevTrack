'use strict';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer = null;

/**
 * Test database strategy:
 *  - Default: an in-memory MongoDB started by mongodb-memory-server, so tests
 *    never touch the developer's real data.
 *  - Optional: TEST_MONGODB_URI, which must point at a database whose name
 *    contains "test" - anything else is refused.
 */
beforeAll(async () => {
  let uri = process.env.TEST_MONGODB_URI;

  if (uri) {
    const dbName = uri.split('/').pop().split('?')[0];
    if (!/test/i.test(dbName)) {
      throw new Error(`Refusing to run tests against "${dbName}": the database name must contain "test"`);
    }
  } else {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('devtrack_test');
  }

  await mongoose.connect(uri);
}, 120000);

afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});
