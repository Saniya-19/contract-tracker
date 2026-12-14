import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp } from '../helpers/testApp.js';
import { addMilestone, createDraftContract, registerUser } from '../helpers/authHelper.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

describe('Contracts API (/api/contracts)', () => {
  test('freelancer creates draft, client cannot create (403), client cannot see drafts (404), outsider gets 404', async () => {
    const fl = await registerUser(app, { email: 'fl1@example.com', role: 'freelancer' });
    const cl = await registerUser(app, { email: 'cl1@example.com', role: 'client' });
    const outsider = await registerUser(app, { email: 'out@example.com', role: 'freelancer' });

    // Client cannot create
    const clCreate = await createDraftContract(app, cl.accessToken, {
      clientEmail: 'cl1@example.com',
    });
    expect(clCreate.status).toBe(403);

    // Freelancer creates draft
    const flCreate = await createDraftContract(app, fl.accessToken, {
      title: 'Draft Website',
      clientEmail: 'cl1@example.com',
      totalAmount: 5000,
    });
    expect(flCreate.status).toBe(201);
    const contractId = flCreate.body.data._id;

    // Client list excludes draft
    const clList = await request(app)
      .get('/api/contracts')
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clList.status).toBe(200);
    expect(clList.body.data).toHaveLength(0);

    // Client cannot view draft directly (404)
    const clGet = await request(app)
      .get(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clGet.status).toBe(404);

    // Non-participant gets 404
    const outsiderGet = await request(app)
      .get(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    expect(outsiderGet.status).toBe(404);
  });

  test('send requires milestones summing exactly to totalAmount; edit blocked after sending (409)', async () => {
    const fl = await registerUser(app, { email: 'fl2@example.com', role: 'freelancer' });
    const cl = await registerUser(app, { email: 'cl2@example.com', role: 'client' });

    const created = await createDraftContract(app, fl.accessToken, {
      title: 'Precision Contract',
      clientEmail: 'cl2@example.com',
      totalAmount: 10000,
    });
    const contractId = created.body.data._id;

    // Cannot send with 0 milestones
    const sendEmpty = await request(app)
      .post(`/api/contracts/${contractId}/send`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(sendEmpty.status).toBe(400);

    // Partial milestone sum (3333.33 + 3333.33 != 10000)
    const m1 = await addMilestone(app, contractId, fl.accessToken, { title: 'Milestone 1', amount: 3333.33 });
    const m2 = await addMilestone(app, contractId, fl.accessToken, { title: 'Milestone 2', amount: 3333.33 });
    expect(m1.status).toBe(201);
    expect(m2.status).toBe(201);

    const sendPartial = await request(app)
      .post(`/api/contracts/${contractId}/send`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(sendPartial.status).toBe(400);

    // Add final split 3333.34 -> exact sum 10000.00 in paise
    const m3 = await addMilestone(app, contractId, fl.accessToken, { title: 'Milestone 3', amount: 3333.34 });
    expect(m3.status).toBe(201);

    // Edit works while draft
    const editDraft = await request(app)
      .patch(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ description: 'Updated while draft' });
    expect(editDraft.status).toBe(200);

    // Send succeeds
    const sendOk = await request(app)
      .post(`/api/contracts/${contractId}/send`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(sendOk.status).toBe(200);
    expect(sendOk.body.data.status).toBe('pending');

    // Edit and delete blocked after sending (409)
    const editAfterSend = await request(app)
      .patch(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ title: 'Should Fail' });
    expect(editAfterSend.status).toBe(409);

    const deleteAfterSend = await request(app)
      .delete(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(deleteAfterSend.status).toBe(409);

    // Client sees pending contract
    const clGet = await request(app)
      .get(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clGet.status).toBe(200);
    expect(clGet.body.data.status).toBe('pending');
  });

  test('enforces accept, reject, and cancel rules and terminal state 409', async () => {
    const fl = await registerUser(app, { email: 'fl3@example.com', role: 'freelancer' });
    const cl = await registerUser(app, { email: 'cl3@example.com', role: 'client' });

    // Reject flow
    const c1 = await createDraftContract(app, fl.accessToken, {
      title: 'Rejected Offer',
      clientEmail: 'cl3@example.com',
      totalAmount: 2000,
    });
    const id1 = c1.body.data._id;
    await addMilestone(app, id1, fl.accessToken, { amount: 2000 });
    await request(app).post(`/api/contracts/${id1}/send`).set('Authorization', `Bearer ${fl.accessToken}`);

    const rejectRes = await request(app)
      .post(`/api/contracts/${id1}/reject`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ rejectionReason: 'Budget mismatch' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('rejected');
    expect(rejectRes.body.data.rejectionReason).toBe('Budget mismatch');

    // Terminal state cannot accept or cancel
    const acceptRejected = await request(app)
      .post(`/api/contracts/${id1}/accept`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(acceptRejected.status).toBe(409);

    // Accept & Cancel flow
    const c2 = await createDraftContract(app, fl.accessToken, {
      title: 'Accepted Then Cancelled',
      clientEmail: 'cl3@example.com',
      totalAmount: 3000,
    });
    const id2 = c2.body.data._id;
    await addMilestone(app, id2, fl.accessToken, { amount: 3000 });
    await request(app).post(`/api/contracts/${id2}/send`).set('Authorization', `Bearer ${fl.accessToken}`);

    // Freelancer cannot accept (403)
    const flAccept = await request(app)
      .post(`/api/contracts/${id2}/accept`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(flAccept.status).toBe(403);

    const clAccept = await request(app)
      .post(`/api/contracts/${id2}/accept`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clAccept.status).toBe(200);
    expect(clAccept.body.data.status).toBe('active');

    // Client cannot cancel (403)
    const clCancel = await request(app)
      .post(`/api/contracts/${id2}/cancel`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clCancel.status).toBe(403);

    const flCancel = await request(app)
      .post(`/api/contracts/${id2}/cancel`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(flCancel.status).toBe(200);
    expect(flCancel.body.data.status).toBe('cancelled');
  });

  test('supports filtering by status, title search, and pagination', async () => {
    const fl = await registerUser(app, { email: 'fl4@example.com', role: 'freelancer' });

    for (let i = 1; i <= 3; i++) {
      await createDraftContract(app, fl.accessToken, {
        title: i === 2 ? 'Alpha Portal' : `Project ${i}`,
        clientEmail: 'client4@example.com',
        totalAmount: 1000 * i,
      });
    }

    const searchRes = await request(app)
      .get('/api/contracts?search=alpha&status=draft')
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].title).toBe('Alpha Portal');

    const pageRes = await request(app)
      .get('/api/contracts?page=2&limit=2')
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(pageRes.status).toBe(200);
    expect(pageRes.body.data).toHaveLength(1);
    expect(pageRes.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 3,
      pages: 2,
    });
  });

  test('deletes a draft contract', async () => {
    const fl = await registerUser(app, { email: 'fl5@example.com', role: 'freelancer' });
    const created = await createDraftContract(app, fl.accessToken, {
      title: 'Disposable Draft',
    });
    const id = created.body.data._id;

    const delRes = await request(app)
      .delete(`/api/contracts/${id}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(delRes.status).toBe(200);

    const getRes = await request(app)
      .get(`/api/contracts/${id}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(getRes.status).toBe(404);
  });
});
