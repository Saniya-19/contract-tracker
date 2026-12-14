import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp } from '../helpers/testApp.js';
import { addMilestone, createDraftContract, registerUser } from '../helpers/authHelper.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

async function setupActiveTwoMilestoneContract() {
  const fl = await registerUser(app, { email: 'm_fl@example.com', role: 'freelancer' });
  const cl = await registerUser(app, { email: 'm_cl@example.com', role: 'client' });

  const cRes = await createDraftContract(app, fl.accessToken, {
    title: 'Two Milestone Build',
    clientEmail: 'm_cl@example.com',
    totalAmount: 10000,
  });
  const contractId = cRes.body.data._id;

  const m1Res = await addMilestone(app, contractId, fl.accessToken, {
    title: 'Phase 1',
    amount: 4000,
  });
  const m2Res = await addMilestone(app, contractId, fl.accessToken, {
    title: 'Phase 2',
    amount: 6000,
  });

  await request(app)
    .post(`/api/contracts/${contractId}/send`)
    .set('Authorization', `Bearer ${fl.accessToken}`);
  await request(app)
    .post(`/api/contracts/${contractId}/accept`)
    .set('Authorization', `Bearer ${cl.accessToken}`);

  return {
    fl,
    cl,
    contractId,
    m1Id: m1Res.body.data._id,
    m2Id: m2Res.body.data._id,
  };
}

describe('Milestones API (/api/contracts/:id/milestones)', () => {
  test('enforces totalAmount sum limit, reorder, and delete renumbering in draft', async () => {
    const fl = await registerUser(app, { email: 'm_draft_fl@example.com', role: 'freelancer' });
    const cRes = await createDraftContract(app, fl.accessToken, {
      clientEmail: 'm_draft_cl@example.com',
      totalAmount: 5000,
    });
    const contractId = cRes.body.data._id;

    const m1 = await addMilestone(app, contractId, fl.accessToken, { title: 'First', amount: 3000 });
    expect(m1.status).toBe(201);

    // Exceeds remaining 2000
    const tooHigh = await addMilestone(app, contractId, fl.accessToken, { title: 'Too High', amount: 2500 });
    expect(tooHigh.status).toBe(400);

    const m2 = await addMilestone(app, contractId, fl.accessToken, { title: 'Second', amount: 1500 });
    const m3 = await addMilestone(app, contractId, fl.accessToken, { title: 'Third', amount: 500 });

    // Reorder
    const reorderRes = await request(app)
      .put(`/api/contracts/${contractId}/milestones/reorder`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ order: [m3.body.data._id, m1.body.data._id, m2.body.data._id] });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.map((m) => m.title)).toEqual(['Third', 'First', 'Second']);

    // Delete middle milestone -> remaining renumber 1, 2
    const delRes = await request(app)
      .delete(`/api/contracts/${contractId}/milestones/${m1.body.data._id}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(delRes.status).toBe(200);

    const listRes = await request(app)
      .get(`/api/contracts/${contractId}/milestones`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(listRes.body.data.map((m) => m.order)).toEqual([1, 2]);
  });

  test('enforces sequential progression, wrong-role 403, submission requirement, revision flow, atomic approve, and auto-completion', async () => {
    const { fl, cl, contractId, m1Id, m2Id } = await setupActiveTwoMilestoneContract();

    // Sequential rule: cannot start milestone 2 before milestone 1 is approved/paid
    const startM2Early = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/start`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(startM2Early.status).toBe(409);

    // Wrong role: client cannot start milestone 1 (403)
    const clientStart = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/start`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(clientStart.status).toBe(403);

    // Freelancer starts M1
    const startM1 = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/start`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(startM1.status).toBe(200);

    // Cannot submit M1 without at least one submission in current round
    const submitEmpty = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ submissionNote: 'Empty submit' });
    expect(submitEmpty.status).toBe(400);

    // Add link submission in round 1 and submit
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/round1' });

    const submitM1 = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ submissionNote: 'Round 1 ready' });
    expect(submitM1.status).toBe(200);
    expect(submitM1.body.data.status).toBe('submitted');

    // Revision request requires >= 5 chars
    const shortRev = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/request-revision`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ revisionNotes: 'fix' });
    expect(shortRev.status).toBe(400);

    // Client requests revision
    const revOk = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/request-revision`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ revisionNotes: 'Improve mobile spacing' });
    expect(revOk.status).toBe(200);
    expect(revOk.body.data.status).toBe('revision_requested');
    expect(revOk.body.data.revisionNotes).toBe('Improve mobile spacing');
    expect(revOk.body.data.revisionCount).toBe(1);

    // Freelancer restarts -> revisionNotes cleared to null
    const restartM1 = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/start`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(restartM1.status).toBe(200);
    expect(restartM1.body.data.status).toBe('in_progress');
    expect(restartM1.body.data.revisionNotes).toBeNull();

    // Must add submission in round 2 before re-submitting
    const submitRound2Empty = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(submitRound2Empty.status).toBe(400);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/round2' });

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`);

    // Atomic transition: two simultaneous approve requests -> exactly one 200 and one 409
    const [approveA, approveB] = await Promise.all([
      request(app)
        .post(`/api/contracts/${contractId}/milestones/${m1Id}/approve`)
        .set('Authorization', `Bearer ${cl.accessToken}`),
      request(app)
        .post(`/api/contracts/${contractId}/milestones/${m1Id}/approve`)
        .set('Authorization', `Bearer ${cl.accessToken}`),
    ]);
    const approveStatuses = [approveA.status, approveB.status].sort();
    expect(approveStatuses).toEqual([200, 409]);

    // Freelancer cannot mark paid (403)
    const flPaid = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/mark-paid`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(flPaid.status).toBe(403);

    // Client marks M1 paid
    const payM1 = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/mark-paid`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ paymentReference: 'UPI-111' });
    expect(payM1.status).toBe(200);
    expect(payM1.body.data.status).toBe('paid');

    // Now M2 can be started, submitted, approved, and paid -> auto-completes contract!
    const startM2 = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/start`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(startM2.status).toBe(200);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/final' });
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/approve`)
      .set('Authorization', `Bearer ${cl.accessToken}`);

    const payM2 = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/mark-paid`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ paymentReference: 'UPI-222' });
    expect(payM2.status).toBe(200);

    const contractAfter = await request(app)
      .get(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(contractAfter.body.data.status).toBe('completed');
    expect(contractAfter.body.data.completedAt).toBeTruthy();
    expect(contractAfter.body.data.progress).toEqual({
      total: 2,
      approved: 0,
      paid: 2,
      percentComplete: 100,
    });
  });
});
