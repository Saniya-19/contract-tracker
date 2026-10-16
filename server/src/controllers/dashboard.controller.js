import { Contract } from '../models/Contract.js';
import { Milestone } from '../models/Milestone.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/dashboard/stats
 * Aggregated metrics and actionable pipeline stats tailored to the user's role.
 *
 * Freelancer:
 * - contractCounts: counts by status (draft, pending, active, completed, rejected, cancelled)
 * - totalContractValue: sum of totalAmount for active and completed contracts
 * - earned: sum of paid milestones
 * - awaitingPayment: sum of approved milestones
 * - inProgressValue: sum of in_progress, submitted, revision_requested milestones
 * - upcomingDeadlines: next 5 pending or in_progress milestones in active contracts
 * - overdueCount: milestones past dueDate and not approved/paid in active contracts
 * - recentActivity: last 5 activity logs across user's contracts
 *
 * Client:
 * - contractCounts: counts by status excluding drafts (pending, active, completed, rejected, cancelled)
 * - totalPayable: sum of unpaid milestones in active contracts
 * - paid: sum of paid milestones across client's contracts
 * - pendingApprovals: milestones in "submitted" status with contractTitle and milestone title
 * - upcomingDeadlines: next 5 pending or in_progress milestones in active contracts
 * - overdueCount: milestones past dueDate and not approved/paid in active contracts
 * - recentActivity: last 5 activity logs across user's contracts
 */
export const getDashboardStats = asyncHandler(async (req, res) => {
  const user = req.user;
  const now = new Date();

  if (user.role === 'freelancer') {
    // ── FREELANCER STATS ──────────────────────────────────────────────────
    const contracts = await Contract.find(
      { freelancer: user._id },
      '_id status totalAmount'
    );

    const allContractIds = contracts.map((c) => c._id);
    const activeContractIds = contracts
      .filter((c) => c.status === 'active')
      .map((c) => c._id);

    // 1. Contract counts by status
    const contractCounts = {
      draft: 0,
      pending: 0,
      active: 0,
      completed: 0,
      rejected: 0,
      cancelled: 0,
    };
    for (const c of contracts) {
      if (contractCounts[c.status] !== undefined) {
        contractCounts[c.status] += 1;
      }
    }

    // 2. Total contract value (active + completed)
    const totalContractValuePaise = contracts
      .filter((c) => c.status === 'active' || c.status === 'completed')
      .reduce((sum, c) => sum + Math.round((c.totalAmount || 0) * 100), 0);
    const totalContractValue = totalContractValuePaise / 100;

    // 3. Milestone financial aggregations
    let earned = 0;
    let awaitingPayment = 0;
    let inProgressValue = 0;

    if (allContractIds.length > 0) {
      const milestoneSums = await Milestone.aggregate([
        { $match: { contract: { $in: allContractIds } } },
        {
          $group: {
            _id: null,
            earnedPaise: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'paid'] },
                  { $round: [{ $multiply: ['$amount', 100] }, 0] },
                  0,
                ],
              },
            },
            awaitingPaymentPaise: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'approved'] },
                  { $round: [{ $multiply: ['$amount', 100] }, 0] },
                  0,
                ],
              },
            },
            inProgressValuePaise: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      '$status',
                      ['in_progress', 'submitted', 'revision_requested'],
                    ],
                  },
                  { $round: [{ $multiply: ['$amount', 100] }, 0] },
                  0,
                ],
              },
            },
          },
        },
      ]);

      if (milestoneSums.length > 0) {
        earned = (milestoneSums[0].earnedPaise || 0) / 100;
        awaitingPayment = (milestoneSums[0].awaitingPaymentPaise || 0) / 100;
        inProgressValue = (milestoneSums[0].inProgressValuePaise || 0) / 100;
      }
    }

    // 4. Upcoming deadlines in active contracts
    let upcomingDeadlines = [];
    if (activeContractIds.length > 0) {
      upcomingDeadlines = await Milestone.aggregate([
        {
          $match: {
            contract: { $in: activeContractIds },
            status: { $in: ['pending', 'in_progress'] },
          },
        },
        { $sort: { dueDate: 1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'contracts',
            localField: 'contract',
            foreignField: '_id',
            as: 'contractDoc',
          },
        },
        { $unwind: '$contractDoc' },
        {
          $project: {
            _id: 1,
            title: 1,
            dueDate: 1,
            amount: 1,
            status: 1,
            order: 1,
            contract: 1,
            contractTitle: '$contractDoc.title',
          },
        },
      ]);
    }

    // 5. Overdue count in active contracts
    let overdueCount = 0;
    if (activeContractIds.length > 0) {
      overdueCount = await Milestone.countDocuments({
        contract: { $in: activeContractIds },
        status: { $nin: ['approved', 'paid'] },
        dueDate: { $lt: now },
      });
    }

    // 6. Recent activity across user's contracts
    let recentActivity = [];
    if (allContractIds.length > 0) {
      recentActivity = await ActivityLog.find({
        contract: { $in: allContractIds },
      })
        .populate('actor', 'name role')
        .sort({ createdAt: -1 })
        .limit(5);
    }

    return res.status(200).json({
      success: true,
      data: {
        role: 'freelancer',
        contractCounts,
        totalContractValue,
        earned,
        awaitingPayment,
        inProgressValue,
        upcomingDeadlines,
        overdueCount,
        recentActivity,
      },
    });
  }

  // ── CLIENT STATS ────────────────────────────────────────────────────────
  const clientContracts = await Contract.find(
    {
      $or: [
        { client: user._id },
        { clientEmail: user.email.toLowerCase() },
      ],
      status: { $ne: 'draft' },
    },
    '_id status totalAmount'
  );

  const clientContractIds = clientContracts.map((c) => c._id);
  const activeClientContractIds = clientContracts
    .filter((c) => c.status === 'active')
    .map((c) => c._id);

  // 1. Contract counts by status (excluding drafts)
  const contractCounts = {
    pending: 0,
    active: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  };
  for (const c of clientContracts) {
    if (contractCounts[c.status] !== undefined) {
      contractCounts[c.status] += 1;
    }
  }

  // 2. Total payable (sum of unpaid milestones in active contracts)
  let totalPayable = 0;
  if (activeClientContractIds.length > 0) {
    const payableAgg = await Milestone.aggregate([
      {
        $match: {
          contract: { $in: activeClientContractIds },
          status: { $ne: 'paid' },
        },
      },
      {
        $group: {
          _id: null,
          totalPaise: {
            $sum: { $round: [{ $multiply: ['$amount', 100] }, 0] },
          },
        },
      },
    ]);
    if (payableAgg.length > 0) {
      totalPayable = (payableAgg[0].totalPaise || 0) / 100;
    }
  }

  // 3. Paid (sum of paid milestones across client's contracts)
  let paid = 0;
  if (clientContractIds.length > 0) {
    const paidAgg = await Milestone.aggregate([
      {
        $match: {
          contract: { $in: clientContractIds },
          status: 'paid',
        },
      },
      {
        $group: {
          _id: null,
          totalPaise: {
            $sum: { $round: [{ $multiply: ['$amount', 100] }, 0] },
          },
        },
      },
    ]);
    if (paidAgg.length > 0) {
      paid = (paidAgg[0].totalPaise || 0) / 100;
    }
  }

  // 4. Pending approvals (milestones in "submitted" status, with contract title and milestone title)
  let pendingApprovals = [];
  if (clientContractIds.length > 0) {
    pendingApprovals = await Milestone.aggregate([
      {
        $match: {
          contract: { $in: clientContractIds },
          status: 'submitted',
        },
      },
      { $sort: { submittedAt: -1, createdAt: -1 } },
      {
        $lookup: {
          from: 'contracts',
          localField: 'contract',
          foreignField: '_id',
          as: 'contractDoc',
        },
      },
      { $unwind: '$contractDoc' },
      {
        $project: {
          _id: 1,
          title: 1,
          amount: 1,
          status: 1,
          submittedAt: 1,
          contract: 1,
          contractTitle: '$contractDoc.title',
        },
      },
    ]);
  }

  // 5. Upcoming deadlines in active contracts
  let upcomingDeadlines = [];
  if (activeClientContractIds.length > 0) {
    upcomingDeadlines = await Milestone.aggregate([
      {
        $match: {
          contract: { $in: activeClientContractIds },
          status: { $in: ['pending', 'in_progress'] },
        },
      },
      { $sort: { dueDate: 1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'contracts',
          localField: 'contract',
          foreignField: '_id',
          as: 'contractDoc',
        },
      },
      { $unwind: '$contractDoc' },
      {
        $project: {
          _id: 1,
          title: 1,
          dueDate: 1,
          amount: 1,
          status: 1,
          order: 1,
          contract: 1,
          contractTitle: '$contractDoc.title',
        },
      },
    ]);
  }

  // 6. Overdue count in active contracts
  let overdueCount = 0;
  if (activeClientContractIds.length > 0) {
    overdueCount = await Milestone.countDocuments({
      contract: { $in: activeClientContractIds },
      status: { $nin: ['approved', 'paid'] },
      dueDate: { $lt: now },
    });
  }

  // 7. Recent activity across user's contracts
  let recentActivity = [];
  if (clientContractIds.length > 0) {
    recentActivity = await ActivityLog.find({
      contract: { $in: clientContractIds },
    })
      .populate('actor', 'name role')
      .sort({ createdAt: -1 })
      .limit(5);
  }

  res.status(200).json({
    success: true,
    data: {
      role: 'client',
      contractCounts,
      totalPayable,
      paid,
      pendingApprovals,
      upcomingDeadlines,
      overdueCount,
      recentActivity,
    },
  });
});

export default { getDashboardStats };
