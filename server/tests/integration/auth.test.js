import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp } from '../helpers/testApp.js';
import { registerUser } from '../helpers/authHelper.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

describe('Auth API (/api/auth)', () => {
  test('registers a new user, hashes password, returns accessToken and sets httpOnly cookie', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Freelancer',
      email: 'jane@example.com',
      password: 'Password123',
      role: 'freelancer',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: 'Jane Freelancer',
      email: 'jane@example.com',
      role: 'freelancer',
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.refreshTokenHash).toBeUndefined();
    expect(res.headers['set-cookie']?.some((c) => c.startsWith('refreshToken='))).toBe(true);
  });

  test('rejects duplicate email registration with 409', async () => {
    await registerUser(app, { email: 'dup@example.com', role: 'freelancer' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Another User',
      email: 'dup@example.com',
      password: 'Password123',
      role: 'client',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test('rejects weak password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak User',
      email: 'weak@example.com',
      password: 'passwordonly',
      role: 'freelancer',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('logs in with valid credentials and rejects wrong password with 401', async () => {
    await registerUser(app, {
      email: 'login@example.com',
      password: 'Password123',
      role: 'client',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword1',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Password123',
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.accessToken).toBeTruthy();
    expect(goodRes.headers['set-cookie']?.some((c) => c.startsWith('refreshToken='))).toBe(true);
  });

  test('GET /api/auth/me requires a valid Bearer access token', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidRes.status).toBe(401);

    const { accessToken, user } = await registerUser(app, {
      email: 'me@example.com',
      role: 'freelancer',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user._id).toBe(user._id);
  });

  test('rotates refresh token and invalidates reused/old refresh tokens', async () => {
    const { cookies: initialCookies } = await registerUser(app, {
      email: 'rotate@example.com',
      role: 'freelancer',
    });

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', initialCookies);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
    const rotatedCookies = refreshRes.headers['set-cookie'];
    expect(rotatedCookies).toBeDefined();

    // Replaying old cookie should fail with 401 and revoke session
    const replayRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', initialCookies);
    expect(replayRes.status).toBe(401);

    // Missing cookie returns 401
    const missingRes = await request(app).post('/api/auth/refresh');
    expect(missingRes.status).toBe(401);
  });

  test('POST /api/auth/logout revokes refresh token so subsequent refresh fails', async () => {
    const { accessToken, cookies } = await registerUser(app, {
      email: 'logout@example.com',
      role: 'client',
    });

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', cookies);
    expect(logoutRes.status).toBe(200);

    const refreshAfterLogout = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookies);
    expect(refreshAfterLogout.status).toBe(401);
  });

  test('enforces role-based access control (403 for wrong role)', async () => {
    const fl = await registerUser(app, { email: 'fl_rbac@example.com', role: 'freelancer' });
    const cl = await registerUser(app, { email: 'cl_rbac@example.com', role: 'client' });

    const flRes = await request(app)
      .get('/api/auth/freelancer-only')
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(flRes.status).toBe(200);

    const clRes = await request(app)
      .get('/api/auth/freelancer-only')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clRes.status).toBe(403);
  });
});
