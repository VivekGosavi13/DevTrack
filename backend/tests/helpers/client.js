'use strict';

const request = require('supertest');
const createApp = require('../../src/app');

const app = createApp();

const DEFAULT_USER = {
  name: 'Test Developer',
  email: 'tester@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
};

/** A supertest agent keeps the auth cookie between requests, like a browser. */
function newAgent() {
  return request.agent(app);
}

async function registerUser(agent, overrides = {}) {
  const payload = { ...DEFAULT_USER, ...overrides };
  const response = await agent.post('/api/auth/register').send(payload);
  return { response, payload, user: response.body?.data?.user };
}

/** Register a fresh user on a fresh agent and return everything needed after. */
async function signedInUser(overrides = {}) {
  const agent = newAgent();
  const unique = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const payload = {
    ...DEFAULT_USER,
    email: overrides.email || `user${unique}@example.com`,
    ...overrides,
  };
  const response = await agent.post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`Failed to register test user: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { agent, user: response.body.data.user, payload };
}

async function createProject(agent, overrides = {}) {
  const response = await agent.post('/api/projects').send({ name: 'Test Project', ...overrides });
  return response;
}

async function createTask(agent, projectId, overrides = {}) {
  const response = await agent.post('/api/tasks').send({ title: 'Test Task', project: projectId, ...overrides });
  return response;
}

module.exports = { app, request, newAgent, registerUser, signedInUser, createProject, createTask, DEFAULT_USER };
