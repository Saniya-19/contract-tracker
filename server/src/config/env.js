import dotenv from 'dotenv';

const nodeEnv = process.env.NODE_ENV || 'development';

// Load environment variables from .env file outside of automated tests
if (nodeEnv !== 'test') {
  dotenv.config();
}

// Validate critical environment variables
if (!process.env.MONGO_URI && nodeEnv !== 'test') {
  console.error('FATAL ERROR: MONGO_URI environment variable is not defined in .env file.');
  process.exit(1);
}

const EXAMPLE_SECRETS = new Set([
  'your_jwt_access_secret_key_here',
  'your_jwt_refresh_secret_key_here',
  'default_access_secret',
  'default_refresh_secret',
]);

const validateProductionSecret = (name, value) => {
  if (!value || value.length < 32 || EXAMPLE_SECRETS.has(value)) {
    console.error(
      `FATAL ERROR: ${name} must be defined, at least 32 characters long, and not an example/default value in production.`
    );
    process.exit(1);
  }
};

if (nodeEnv === 'production') {
  validateProductionSecret('JWT_ACCESS_SECRET', process.env.JWT_ACCESS_SECRET);
  validateProductionSecret('JWT_REFRESH_SECRET', process.env.JWT_REFRESH_SECRET);
}

const cookieSameSiteRaw = (process.env.COOKIE_SAME_SITE || 'lax').trim().toLowerCase();
const COOKIE_SAME_SITE = ['lax', 'strict', 'none'].includes(cookieSameSiteRaw)
  ? cookieSameSiteRaw
  : 'lax';

// Export validated configuration object
export const env = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || '',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'default_access_secret',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  COOKIE_SAME_SITE,
  NODE_ENV: nodeEnv,
  ALLOW_SEED: process.env.ALLOW_SEED === 'true',
  // Cloudinary – optional. If absent the server still boots; file uploads return 503.
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
};

export const getAllowedOrigins = () =>
  env.CLIENT_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
