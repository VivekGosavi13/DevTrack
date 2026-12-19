'use strict';

const { app, request, newAgent, signedInUser, DEFAULT_USER } = require('./helpers/client');

describe('Authentication', () => {
  it('registers a user and returns only public fields', async () => {
    const agent = newAgent();
    const res = await agent.post('/api/auth/register').send(DEFAULT_USER);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(DEFAULT_USER.email);
    expect(res.body.data.user.name).toBe(DEFAULT_USER.name);
    expect(res.body.data.user).toHaveProperty('id');
    expect(res.body.data.user).not.toHaveProperty('password');
    expect(res.body.data.user).not.toHaveProperty('__v');
  });

  it('sets an HttpOnly auth cookie on registration', async () => {
    const agent = newAgent();
    const res = await agent.post('/api/auth/register').send(DEFAULT_USER);

    const cookies = res.headers['set-cookie'] || [];
    const authCookie = cookies.find((cookie) => cookie.startsWith('devtrack_token='));
    expect(authCookie).toBeDefined();
    expect(authCookie).toMatch(/HttpOnly/i);
  });

  it('rejects a duplicate email with 409', async () => {
    const agent = newAgent();
    await agent.post('/api/auth/register').send(DEFAULT_USER);
    const res = await agent.post('/api/auth/register').send(DEFAULT_USER);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('rejects an invalid email and a short password with field errors', async () => {
    const agent = newAgent();
    const res = await agent
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short', confirmPassword: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const fields = res.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password', 'name']));
  });

  it('rejects mismatched passwords', async () => {
    const agent = newAgent();
    const res = await agent
      .post('/api/auth/register')
      .send({ ...DEFAULT_USER, confirmPassword: 'DifferentPassword1' });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((error) => error.field === 'confirmPassword')).toBe(true);
  });

  it('logs in with correct credentials and rejects a wrong password', async () => {
    const agent = newAgent();
    await agent.post('/api/auth/register').send(DEFAULT_USER);
    await agent.post('/api/auth/logout');

    const bad = await agent.post('/api/auth/login').send({ email: DEFAULT_USER.email, password: 'WrongPassword1' });
    expect(bad.status).toBe(401);
    expect(bad.body.message).toMatch(/invalid email or password/i);

    const good = await agent.post('/api/auth/login').send({ email: DEFAULT_USER.email, password: DEFAULT_USER.password });
    expect(good.status).toBe(200);
    expect(good.body.data.user.email).toBe(DEFAULT_USER.email);
  });

  it('requires authentication for /api/auth/me', async () => {
    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);

    const { agent } = await signedInUser();
    const authed = await agent.get('/api/auth/me');
    expect(authed.status).toBe(200);
    expect(authed.body.data.user).toHaveProperty('email');
  });

  it('logs out and clears the session', async () => {
    const { agent } = await signedInUser();
    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(401);
  });

  it('changes the password and invalidates the old one', async () => {
    const { agent, payload } = await signedInUser();

    const wrongCurrent = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'NotMyPassword1', newPassword: 'BrandNewPass1', confirmNewPassword: 'BrandNewPass1' });
    expect(wrongCurrent.status).toBe(400);

    const changed = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: payload.password, newPassword: 'BrandNewPass1', confirmNewPassword: 'BrandNewPass1' });
    expect(changed.status).toBe(200);

    const fresh = newAgent();
    const oldLogin = await fresh.post('/api/auth/login').send({ email: payload.email, password: payload.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await fresh.post('/api/auth/login').send({ email: payload.email, password: 'BrandNewPass1' });
    expect(newLogin.status).toBe(200);
  });

  it('invalidates tokens issued before a password change', async () => {
    const agent = newAgent();
    const payload = { ...DEFAULT_USER, email: `rotate${Date.now()}@example.com` };

    const register = await agent.post('/api/auth/register').send(payload);
    expect(register.status).toBe(201);

    const oldCookie = (register.headers['set-cookie'] || []).find((value) => value.startsWith('devtrack_token='));
    const oldToken = oldCookie.split(';')[0].split('=')[1];

    const before = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${oldToken}`);
    expect(before.status).toBe(200);

    const changed = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: payload.password, newPassword: 'RotatedPass456', confirmNewPassword: 'RotatedPass456' });
    expect(changed.status).toBe(200);

    const newCookie = (changed.headers['set-cookie'] || []).find((value) => value.startsWith('devtrack_token='));
    const newToken = newCookie.split(';')[0].split('=')[1];
    expect(newToken).not.toBe(oldToken);

    const staleSession = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${oldToken}`);
    expect(staleSession.status).toBe(401);
    expect(staleSession.body.message).toMatch(/no longer valid/i);

    const freshSession = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${newToken}`);
    expect(freshSession.status).toBe(200);

    // The stale cookie is rejected on a real protected resource too, not just /me.
    const staleProjects = await request(app).get('/api/projects').set('Authorization', `Bearer ${oldToken}`);
    expect(staleProjects.status).toBe(401);
  });

  it('accepts a token issued before token versioning existed', async () => {
    const jwt = require('jsonwebtoken');
    const { env } = require('../src/config/env');

    const { user } = await signedInUser();
    const legacyToken = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '1d' });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${legacyToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(user.id);
  });

  it('updates the profile and blocks a duplicate email', async () => {
    const first = await signedInUser();
    const second = await signedInUser();

    const updated = await first.agent.put('/api/users/profile').send({ name: 'Renamed Developer' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.user.name).toBe('Renamed Developer');

    const conflict = await first.agent.put('/api/users/profile').send({ email: second.user.email });
    expect(conflict.status).toBe(409);
  });
});
