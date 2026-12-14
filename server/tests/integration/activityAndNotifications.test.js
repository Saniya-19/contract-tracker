import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp } from '../helpers/testApp.js';
import { addMilestone, createDraftContract, registerUser } from '../helpers/authHelper.js';
import { ActivityLog } from '../../src/models/ActivityLog.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

describe('Activity Log & Notifications', () => {
  test('logs lifecycle events in order, notifies only target recipients, and blocks ActivityLog mutations', async () => {
    const fl = await registerUser(app, { email: 'act_fl@example.com', role: 'freelancer' });
    const cl = await registerUser(app, { email: 'act_cl@example.com', role: 'client' });
    const outsider = await registerUser(app, { email: 'act_out@example.com', role: 'client' });

    const cRes = await createDraftContract(app, fl.accessToken, {
      title: 'Audit Trail Contract',
      clientEmail: 'act_cl@example.com',
      totalAmount: 5000,
    });
    const contractId = cRes.body.data._id;
    const mRes = await addMilestone(app, contractId, fl.accessToken, { amount: 5000 });
    const milestoneId = mRes.body.data._id;

    // Send -> notifies client, NOT freelancer
    await request(app).post(`/api/contracts/${contractId}/send`).set('Authorization', `Bearer ${fl.accessToken}`);

    const flCountAfterSend = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(flCountAfterSend.body.data.unreadCount).toBe(0);

    const clCountAfterSend = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clCountAfterSend.body.data.unreadCount).toBe(1);

    // Accept -> notifies freelancer
    await request(app).post(`/api/contracts/${contractId}/accept`).set('Authorization', `Bearer ${cl.accessToken}`);
    // Start, submit, approve, mark paid -> completes contract
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/start`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/work' });
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/approve`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/mark-paid`)
      .set('Authorization', `Bearer ${cl.accessToken}`);

    // Verify activity log sequence (newest first from API -> reverse for chronological)
    const activityRes = await request(app)
      .get(`/api/contracts/${contractId}/activity?limit=50`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(activityRes.status).toBe(200);
    const actionsChronological = [...activityRes.body.data].reverse().map((a) => a.action);
    expect(actionsChronological).toEqual([
      'CONTRACT_CREATED',
      'MILESTONE_ADDED',
      'CONTRACT_SENT',
      'CONTRACT_ACCEPTED',
      'MILESTONE_STARTED',
      'SUBMISSION_ADDED',
      'MILESTONE_SUBMITTED',
      'MILESTONE_APPROVED',
      'MILESTONE_PAID',
      'CONTRACT_COMPLETED',
    ]);

    // Filter activity by milestone
    const mActivityRes = await request(app)
      .get(`/api/contracts/${contractId}/activity?milestone=${milestoneId}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(mActivityRes.status).toBe(200);
    expect(mActivityRes.body.data.every((a) => a.milestone === milestoneId)).toBe(true);

    // ActivityLog schema append-only hooks block updates and deletes
    const logId = activityRes.body.data[0]._id;
    await expect(ActivityLog.updateOne({ _id: logId }, { message: 'tampered' })).rejects.toThrow(/append-only/i);
    await expect(ActivityLog.findOneAndUpdate({ _id: logId }, { message: 'tampered' })).rejects.toThrow(/append-only/i);
    await expect(ActivityLog.deleteOne({ _id: logId })).rejects.toThrow(/append-only/i);
    await expect(ActivityLog.findOneAndDelete({ _id: logId })).rejects.toThrow(/append-only/i);

    // Notifications: mark one read, read-all, isolation across users
    const clNotifs = await request(app)
      .get('/api/notifications?unread=true')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clNotifs.status).toBe(200);
    expect(clNotifs.body.data.length).toBeGreaterThanOrEqual(2);
    const firstNotifId = clNotifs.body.data[0]._id;

    // Outsider cannot mark or delete client's notification (404)
    const outsiderRead = await request(app)
      .patch(`/api/notifications/${firstNotifId}/read`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    expect(outsiderRead.status).toBe(404);

    const outsiderDel = await request(app)
      .delete(`/api/notifications/${firstNotifId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    expect(outsiderDel.status).toBe(404);

    // Client marks one read
    const markOne = await request(app)
      .patch(`/api/notifications/${firstNotifId}/read`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(markOne.status).toBe(200);
    expect(markOne.body.data.read).toBe(true);

    // Client marks all read
    const markAll = await request(app)
      .post('/api/notifications/read-all')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(markAll.status).toBe(200);

    const clUnreadAfter = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clUnreadAfter.body.data.unreadCount).toBe(0);

    // Client deletes notification
    const delOne = await request(app)
      .delete(`/api/notifications/${firstNotifId}`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(delOne.status).toBe(200);
  });
});
