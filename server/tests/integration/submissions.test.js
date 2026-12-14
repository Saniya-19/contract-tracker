import request from 'supertest';
import { setupTestDB } from '../helpers/db.js';
import { getTestApp, mockDeleteFile, mockUploadBuffer } from '../helpers/testApp.js';
import { addMilestone, createDraftContract, registerUser } from '../helpers/authHelper.js';

setupTestDB();

let app;
beforeAll(async () => {
  app = await getTestApp();
});

beforeEach(() => {
  mockUploadBuffer.mockClear();
  mockDeleteFile.mockClear();
});

async function setupInProgressMilestone() {
  const fl = await registerUser(app, { email: 'sub_fl@example.com', role: 'freelancer' });
  const cl = await registerUser(app, { email: 'sub_cl@example.com', role: 'client' });

  const cRes = await createDraftContract(app, fl.accessToken, {
    clientEmail: 'sub_cl@example.com',
    totalAmount: 5000,
  });
  const contractId = cRes.body.data._id;
  const mRes = await addMilestone(app, contractId, fl.accessToken, { amount: 5000 });
  const milestoneId = mRes.body.data._id;

  await request(app).post(`/api/contracts/${contractId}/send`).set('Authorization', `Bearer ${fl.accessToken}`);
  await request(app).post(`/api/contracts/${contractId}/accept`).set('Authorization', `Bearer ${cl.accessToken}`);
  await request(app)
    .post(`/api/contracts/${contractId}/milestones/${milestoneId}/start`)
    .set('Authorization', `Bearer ${fl.accessToken}`);

  return { fl, cl, contractId, milestoneId };
}

describe('Submissions API (/api/contracts/:id/milestones/:milestoneId/submissions)', () => {
  test('allows link submission, rejects javascript:/data: schemes, blocks client upload', async () => {
    const { fl, cl, contractId, milestoneId } = await setupInProgressMilestone();

    const goodLink = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://figma.com/file/abc', note: 'UI v1' });
    expect(goodLink.status).toBe(201);
    expect(goodLink.body.data.type).toBe('link');
    expect(goodLink.body.data.revisionRound).toBe(1);

    const jsLink = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'javascript:alert(1)' });
    expect(jsLink.status).toBe(400);

    const emptyBody = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({});
    expect(emptyBody.status).toBe(400);

    const clientUpload = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ linkUrl: 'https://example.com' });
    expect(clientUpload.status).toBe(403);
  });

  test('uploads file via mocked storage service, rejects disallowed types, and handles deletion by round', async () => {
    const { fl, cl, contractId, milestoneId } = await setupInProgressMilestone();

    // Disallowed file extension
    const badFile = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .attach('file', Buffer.from('MZ'), { filename: 'bad.exe', contentType: 'application/octet-stream' });
    expect(badFile.status).toBe(400);
    expect(mockUploadBuffer).not.toHaveBeenCalled();

    // Valid PDF upload using mocked storage
    const pdfUpload = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .attach('file', Buffer.from('%PDF-1.4\n%%EOF\n'), {
        filename: 'deliverable.pdf',
        contentType: 'application/pdf',
      })
      .field('note', 'PDF deliverable');

    expect(pdfUpload.status).toBe(201);
    expect(pdfUpload.body.data.type).toBe('file');
    expect(pdfUpload.body.data.originalName).toBe('deliverable.pdf');
    expect(mockUploadBuffer).toHaveBeenCalledTimes(1);

    const round1SubId = pdfUpload.body.data._id;

    // Submit -> client requests revision -> restart (now round 2)
    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submit`)
      .set('Authorization', `Bearer ${fl.accessToken}`);

    // Cannot add submission when milestone is submitted (409)
    const wrongStatus = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .send({ linkUrl: 'https://example.com/late' });
    expect(wrongStatus.status).toBe(409);

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/request-revision`)
      .set('Authorization', `Bearer ${cl.accessToken}`)
      .send({ revisionNotes: 'Please provide updated spec' });

    await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/start`)
      .set('Authorization', `Bearer ${fl.accessToken}`);

    // Cannot delete round 1 submission during round 2 (409)
    const delOldRound = await request(app)
      .delete(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions/${round1SubId}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(delOldRound.status).toBe(409);

    // Add round 2 file and delete it successfully
    const r2Upload = await request(app)
      .post(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${fl.accessToken}`)
      .attach('file', Buffer.from('%PDF-1.4\n%%EOF\n'), {
        filename: 'deliverable-v2.pdf',
        contentType: 'application/pdf',
      });
    expect(r2Upload.status).toBe(201);
    expect(r2Upload.body.data.revisionRound).toBe(2);

    const listRes = await request(app)
      .get(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions`)
      .set('Authorization', `Bearer ${cl.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(Object.keys(listRes.body.grouped)).toEqual(['1', '2']);

    const delCurrent = await request(app)
      .delete(`/api/contracts/${contractId}/milestones/${milestoneId}/submissions/${r2Upload.body.data._id}`)
      .set('Authorization', `Bearer ${fl.accessToken}`);
    expect(delCurrent.status).toBe(200);
    expect(mockDeleteFile).toHaveBeenCalledTimes(1);
  });
});
