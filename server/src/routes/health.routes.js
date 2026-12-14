import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

/**
 * @route   GET /api/health
 * @desc    Health check endpoint reporting API and database connection status
 * @access  Public
 */
router.get('/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  const dbStatus = isConnected ? 'connected' : 'disconnected';

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    db: dbStatus,
    message: isConnected ? 'API is running' : 'API is degraded: database disconnected',
    timestamp: new Date().toISOString(),
  });
});

export default router;
