import request from 'supertest';

export async function registerUser(app, overrides = {}) {
  const payload = {
    name: overrides.name || 'Test User',
    email: overrides.email || `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@example.com`,
    password: overrides.password || 'Password123',
    role: overrides.role || 'freelancer',
  };

  const res = await request(app).post('/api/auth/register').send(payload);
  return {
    res,
    user: res.body.user,
    accessToken: res.body.accessToken,
    cookies: res.headers['set-cookie'],
  };
}

export async function createDraftContract(app, freelancerToken, overrides = {}) {
  const payload = {
    title: overrides.title || 'Sample Contract',
    description: overrides.description || 'Contract description',
    clientEmail: overrides.clientEmail || 'client@example.com',
    totalAmount: overrides.totalAmount ?? 10000,
    currency: overrides.currency || 'INR',
    ...overrides,
  };

  const res = await request(app)
    .post('/api/contracts')
    .set('Authorization', `Bearer ${freelancerToken}`)
    .send(payload);

  return res;
}

export async function addMilestone(app, contractId, freelancerToken, overrides = {}) {
  const payload = {
    title: overrides.title || 'Milestone 1',
    description: overrides.description || 'Milestone deliverable',
    amount: overrides.amount ?? 10000,
    dueDate: overrides.dueDate || '2026-12-30T00:00:00.000Z',
  };

  const res = await request(app)
    .post(`/api/contracts/${contractId}/milestones`)
    .set('Authorization', `Bearer ${freelancerToken}`)
    .send(payload);

  return res;
}
