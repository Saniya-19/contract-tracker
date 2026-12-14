import { jest } from '@jest/globals';

export const mockUploadBuffer = jest.fn(async (buffer, { originalName }) => ({
  url: `https://res.cloudinary.com/test_cloud/raw/upload/v1/mock_${originalName}`,
  publicId: `contract-tracker/mock_${Date.now()}_${originalName}`,
  resourceType: 'raw',
}));

export const mockDeleteFile = jest.fn(async () => undefined);

export async function getTestApp() {
  jest.unstable_mockModule('../../src/services/storage.js', () => ({
    uploadBuffer: mockUploadBuffer,
    deleteFile: mockDeleteFile,
    default: {
      uploadBuffer: mockUploadBuffer,
      deleteFile: mockDeleteFile,
    },
  }));

  const { default: app } = await import('../../src/app.js');
  return app;
}
