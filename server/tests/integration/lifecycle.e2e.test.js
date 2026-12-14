import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp, mockUploadBuffer } from '../helpers/testApp.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

beforeEach(() => {
  mockUploadBuffer.mockClear();
});

describe('Full Contract Lifecycle End-to-End', () => {
  test('runs complete flow from registration to completed contract', async () => {
    // 1. Register freelancer & client
    const flReg = await request(app).post('/api/auth/register').send({
      name: 'E2E Freelancer',
      email: 'e2e_fl@example.com',
      password: 'Password123',
      role: 'freelancer',
    });
    const clReg = await request(app).post('/api/auth/register').send({
      name: 'E2E Client',
      email: 'e2e_cl@example.com',
      password: 'Password123',
      role: 'client',
    });

    const flToken = flReg.body.accessToken;
    const clToken = clReg.body.accessToken;

    // 2. Create draft contract & 2 milestones
    const contractRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${flToken}`)
      .send({
        title: 'E2E Mobile App',
        description: 'Complete build',
        clientEmail: 'e2e_cl@example.com',
        totalAmount: 15000,
        currency: 'INR',
      });
    const contractId = contractRes.body.data._id;

    const m1 = await request(app)
      .post(`/api/contracts/${contractId}/milestones`)
      .set('Authorization', `Bearer ${flToken}`)
      .send({
        title: 'Design System',
        amount: 5000,
        dueDate: '2026-12-20T00:00:00.000Z',
      });
    const m2 = await request(app)
      .post(`/api/contracts/${contractId}/milestones`)
      .set('Authorization', `Bearer ${flToken}`)
      .send({
        title: 'Production Build',
        amount: 10000,
        dueDate: '2026-12-30T00:00:00.000Z',
      });

    // 3. Send & Accept
    await request(app)
      .post(`/api/contracts/${contractId}/send`)
      .set('Authorization', `Bearer ${flToken}`)
      .expect(200);
    await request(app)
      .post(`/api/contracts/${contractId}/accept`)
      .set('Authorization', `Bearer ${clToken}`)
      .expect(200);

    // 4. M1: start -> upload PDF + link -> submit -> revision -> restart -> link -> submit -> approve -> pay
    const m1Id = m1.body.data._id;
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/start`)
      .set('Authorization', `Bearer ${flToken}`)
      .expect(200);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submissions`)
      .set('Authorization', `Bearer ${flToken}`)
      .attach('file', Buffer.from('%PDF-1.4\n%%EOF\n'), {
        filename: 'ui-spec.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submissions`)
      .set('Authorization', `Bearer ${flToken}`)
      .send({ linkUrl: 'https://figma.com/file/e2e' })
      .expect(201);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submit`)
      .set('Authorization', `Bearer ${flToken}`)
      .send({ submissionNote: 'Round 1 complete' })
      .expect(200);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/request-revision`)
      .set('Authorization', `Bearer ${clToken}`)
      .send({ revisionNotes: 'Please adjust header spacing' })
      .expect(200);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/start`)
      .set('Authorization', `Bearer ${flToken}`)
      .expect(200);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submissions`)
      .set('Authorization', `Bearer ${flToken}`)
      .send({ linkUrl: 'https://figma.com/file/e2e-v2' })
      .expect(201);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/submit`)
      .set('Authorization', `Bearer ${flToken}`)
      .expect(200);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/approve`)
      .set('Authorization', `Bearer ${clToken}`)
      .expect(200);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m1Id}/mark-paid`)
      .set('Authorization', `Bearer ${clToken}`)
      .send({ paymentReference: 'REF-1' })
      .expect(200);

    // 5. M2: start -> link -> submit -> approve -> pay -> auto-complete
    const m2Id = m2.body.data._id;
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/start`)
      .set('Authorization', `Bearer ${flToken}`)
      .expect(200);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/submissions`)
      .set('Authorization', `Bearer ${flToken}`)
      .send({ linkUrl: 'https://github.com/example/release' })
      .expect(201);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/submit`)
      .set('Authorization', `Bearer ${flToken}`)
      .expect(200);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/approve`)
      .set('Authorization', `Bearer ${clToken}`)
      .expect(200);
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${m2Id}/mark-paid`)
      .set('Authorization', `Bearer ${clToken}`)
      .send({ paymentReference: 'REF-2' })
      .expect(200);

    // 6. Verify completed contract, dashboard stats, and notifications
    const finalContract = await request(app)
      .get(`/api/contracts/${contractId}`)
      .set('Authorization', `Bearer ${flToken}`);
    expect(finalContract.body.data.status).toBe('completed');

    const flDash = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${flToken}`);
    expect(flDash.body.data.earned).toBe(15000);
    expect(flDash.body.data.contractCounts.completed).toBe(1);

    const clDash = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${clToken}`);
    expect(clDash.body.data.paid).toBe(15000);
    expect(clDash.body.data.contractCounts.completed).toBe(1);

    const flNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${flToken}`);
    expect(flNotifs.body.data.some((n) => n.type === 'CONTRACT_COMPLETED')).toBe(true);

    const clNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${clToken}`);
    expect(clNotifs.body.data.some((n) => n.type === 'CONTRACT_COMPLETED')).toBe(true);
  });
});
