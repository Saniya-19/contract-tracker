import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

// Protect dashboard stats with authentication
router.use(authenticate);

router.get('/stats', getDashboardStats);

export default router;
