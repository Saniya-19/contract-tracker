import mongoose from 'mongoose';
import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp } from '../helpers/testApp.js';
import { addMilestone, createDraftContract, registerUser } from '../helpers/authHelper.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

describe('Dashboard Stats & Health Check', () => {
  test('computes accurate dashboard metrics for both freelancer and client', async () => {
    const fl = await registerUser(app, { email: 'dash_fl@example.com', role: 'freelancer' });
    const cl = await registerUser(app, { email: 'dash_cl@example.com', role: 'client' });

    const cRes = await createDraftContract(app, fl.accessToken, {
      title: 'Dashboard Accuracy Contract',
      clientEmail: 'dash_cl@example.com',
      totalAmount: 10000,
    });
    const contractId = cRes.body.data._id;

    const pastDue = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const futureDue = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

    const m1 = await addMilestone(app, contractId, fl.accessToken, {
      title: 'M1 Paid',
      amount: 3000,
      dueDate: futureDue,
    });
    const m2 = await addMilestone(app, contractId, fl.accessToken, {
      title: 'M2 Approved',
      amount: 2500,
      dueDate: futureDue,
    });
    const m3 = await addMilestone(app, contractId, fl.accessToken, {
      title: 'M3 Submitted Overdue',
      amount: 4500,
      dueDate: pastDue,
    });

    await request(app).post(`/api/contracts/${contractId}/send`).set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app).post(`/api/contracts/${contractId}/accept`).set('Authorization', `Bearer ${cl.accessToken}`);

    // M1 -> paid
    await request(app).post(`/api/contracts/${contractId}/milestones/${m1.body.data._id}/start`).set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1.body.data._id}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/1' });
    await request(app).post(`/api/contracts/${contractId}/milestones/${m1.body.data._id}/submit`).set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app).post(`/api/contracts/${contractId}/milestones/${m1.body.data._id}/approve`).set('Authorization', `Bearer ${cl.accessToken}`);
    await request(app).post(`/api/contracts/${contractId}/milestones/${m1.body.data._id}/mark-paid`).set('Authorization', `Bearer ${cl.accessToken}`);

    // M2 -> approved (awaiting payment)
    await request(app).post(`/api/contracts/${contractId}/milestones/${m2.body.data._id}/start`).set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2.body.data._id}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/2' });
    await request(app).post(`/api/contracts/${contractId}/milestones/${m2.body.data._id}/submit`).set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app).post(`/api/contracts/${contractId}/milestones/${m2.body.data._id}/approve`).set('Authorization', `Bearer ${cl.accessToken}`);

    // M3 -> submitted (and overdue)
    await request(app).post(`/api/contracts/${contractId}/milestones/${m3.body.data._id}/start`).set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m3.body.data._id}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/3' });
    await request(app).post(`/api/contracts/${contractId}/milestones/${m3.body.data._id}/submit`).set('Authorization', `Bearer ${fl.accessToken}`);

    const flStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(flStats.status).toBe(200);
    expect(flStats.body.data).toMatchObject({
      role: 'freelancer',
      totalContractValue: 10000,
      earned: 3000,
      awaitingPayment: 2500,
      inProgressValue: 4500,
      overdueCount: 1,
      contractCounts: { active: 1 },
    });

    const clStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clStats.status).toBe(200);
    expect(clStats.body.data).toMatchObject({
      role: 'client',
      totalPayable: 7000,
      paid: 3000,
      overdueCount: 1,
      contractCounts: { active: 1 },
    });
    expect(clStats.body.data.pendingApprovals).toHaveLength(1);
    expect(clStats.body.data.pendingApprovals[0].title).toBe('M3 Submitted Overdue');
  });

  test('GET /api/health reports db connected (200) and disconnected (503)', async () => {
    const connectedRes = await request(app).get('/api/health');
    expect(connectedRes.status).toBe(200);
    expect(connectedRes.body.success).toBe(true);
    expect(connectedRes.body.db).toBe('connected');

    await mongoose.disconnect();
    const disconnectedRes = await request(app).get('/api/health');
    expect(disconnectedRes.status).toBe(503);
    expect(disconnectedRes.body.success).toBe(false);
    expect(disconnectedRes.body.db).toBe('disconnected');

    await mongoose.connect(process.env.MONGO_URI);
  });
});
