import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { env, getAllowedOrigins } from './config/env.js';
import routes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Trust first proxy (e.g. Render) in production for accurate IPs and secure cookies
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security HTTP headers & response compression
app.use(helmet());
app.use(compression());

// Cross-Origin Resource Sharing configuration (supports comma-separated CLIENT_URL)
const allowedOrigins = getAllowedOrigins();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Rate limiting middleware
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.',
  },
});
app.use(limiter);

// HTTP request logger (development mode only)
if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Body parsers and cookie parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Mount API routes under /api prefix
app.use('/api', routes);

// 404 Handler middleware for unknown endpoints
app.use(notFound);

// Global Error Handler middleware
app.use(errorHandler);

export default app;
