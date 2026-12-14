import path from 'node:path';

// Strictly test-only environment variables; never load real .env or real DB
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_jest_suite_32chars';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_jest_suite_32chars';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.COOKIE_SAME_SITE = 'lax';
process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud';
process.env.CLOUDINARY_API_KEY = 'test_api_key';
process.env.CLOUDINARY_API_SECRET = 'test_api_secret';
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(
  process.cwd(),
  'node_modules/.cache/mongodb-binaries'
);
