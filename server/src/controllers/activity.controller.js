import mongoose from 'mongoose';
import { ActivityLog } from '../models/ActivityLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * GET /api/contracts/:id/activity
 * List activity logs for a specific contract.
 *
 * Query params:
 * - milestone: optional ObjectId to filter activity for a single milestone
 * - page: default 1
 * - limit: default 20, max 100
 *
 * Returns newest entries first, populated with actor name and role only.
 */
export const getContractActivity = asyncHandler(async (req, res) => {
  const { milestone, page = 1, limit = 20 } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { contract: req.contract._id };

  if (milestone) {
    if (!mongoose.isValidObjectId(milestone)) {
      throw new ApiError(400, 'Invalid milestone ID');
    }
    filter.milestone = milestone;
  }

  const total = await ActivityLog.countDocuments(filter);
  const pages = Math.ceil(total / limitNum) || 1;

  const logs = await ActivityLog.find(filter)
    .populate('actor', 'name role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  res.status(200).json({
    success: true,
    data: logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages,
    },
  });
});

export default { getContractActivity };
