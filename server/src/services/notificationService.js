import { Notification } from '../models/Notification.js';

/**
 * Dispatch in-app notifications to target users.
 *
 * Rules:
 * - Skips null / undefined user IDs.
 * - Skips the actor who initiated the event (actorId).
 * - Deduplicates user IDs.
 * - Bulk inserts with Notification.insertMany.
 * - Catches and logs errors without failing the main request.
 * - Single place where email notifications will be plugged in (Phase 9).
 *
 * @param {object} params
 * @param {(string|mongoose.Types.ObjectId)[]} params.userIds - Candidate recipients
 * @param {string} params.type - One of ACTION constants
 * @param {string} params.message - Notification message (max 300)
 * @param {string|mongoose.Types.ObjectId} [params.contract] - Contract reference
 * @param {string|mongoose.Types.ObjectId} [params.milestone] - Milestone reference
 * @param {string} [params.link] - Frontend route (e.g., "/contracts/:id")
 * @param {string|mongoose.Types.ObjectId} [params.actorId] - ID of actor to exclude
 */
export const notifyUsers = async ({
  userIds = [],
  type,
  message,
  contract = null,
  milestone = null,
  link = null,
  actorId = null,
}) => {
  try {
    const actorIdStr = actorId ? actorId.toString() : null;

    // Filter out falsy IDs and the actor, then dedupe
    const uniqueIds = Array.from(
      new Set(
        userIds
          .filter(Boolean)
          .map((id) => (id._id ? id._id.toString() : id.toString()))
          .filter((idStr) => idStr !== actorIdStr)
      )
    );

    if (uniqueIds.length === 0) {
      return;
    }

    const contractId = contract?._id || contract || null;
    const milestoneId = milestone?._id || milestone || null;
    const defaultLink = contractId ? `/contracts/${contractId}` : null;

    const notificationDocs = uniqueIds.map((userId) => ({
      user: userId,
      type,
      message,
      contract: contractId,
      milestone: milestoneId,
      link: link || defaultLink,
      read: false,
      readAt: null,
    }));

    await Notification.insertMany(notificationDocs);

    // TODO Phase 9: Hook in email delivery here (e.g. SendGrid / Resend) as the single notification dispatch point.
  } catch (err) {
    // Notifications should never crash the main transaction/response
    console.error('[notificationService] Failed to dispatch notifications:', err.message);
  }
};

export default { notifyUsers };
