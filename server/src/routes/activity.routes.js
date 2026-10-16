import { Router } from 'express';
import { getContractActivity } from '../controllers/activity.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { loadContract } from '../middleware/loadContract.js';

const router = Router({ mergeParams: true });

// Protect with authentication and contract loading
router.use(authenticate, loadContract);

router.get('/', getContractActivity);

export default router;
