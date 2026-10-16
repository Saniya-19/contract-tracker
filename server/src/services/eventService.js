import { logActivity } from './activityService.js';
import { notifyUsers } from './notificationService.js';

/**
 * Single orchestration function to record an activity log entry and dispatch notifications.
 * Ensures controller logic stays clean and deduplicated.
 *
 * @param {object} params
 * @param {string} params.action - One of ACTION constants
 * @param {object} params.contractDoc - Contract document or object with _id, freelancer, client
 * @param {object} [params.milestoneDoc] - Milestone document or object (optional)
 * @param {object|string} params.actor - User object or User ObjectId who performed the action
 * @param {string} [params.actorRole] - 'freelancer' | 'client' | 'system' (inferred if omitted)
 * @param {string} params.message - Human-readable description (max 300 chars)
 * @param {object} [params.meta] - Metadata (amounts, statuses, notes, etc.)
 * @param {object} [params.notify] - Notification instructions { to: 'freelancer' | 'client' | 'both' | 'none' | 'other' }
 */
export const recordEvent = async ({
  action,
  contractDoc,
  milestoneDoc = null,
  actor,
  actorRole = null,
  message,
  meta = null,
  notify = { to: 'none' },
}) => {
  const actorId = actor?._id || actor;
  const contractId = contractDoc?._id || contractDoc;
  const milestoneId = milestoneDoc?._id || milestoneDoc || null;

  // Resolve actorRole if not explicitly supplied
  let resolvedRole = actorRole;
  if (!resolvedRole) {
    if (actor?.role) {
      resolvedRole = actor.role;
    } else if (contractDoc?.freelancer && contractDoc.freelancer.equals?.(actorId)) {
      resolvedRole = 'freelancer';
    } else if (contractDoc?.client && contractDoc.client.equals?.(actorId)) {
      resolvedRole = 'client';
    } else {
      resolvedRole = 'freelancer';
    }
  }

  // 1. Write append-only activity log
  await logActivity({
    contract: contractId,
    milestone: milestoneId,
    actor: actorId,
    actorRole: resolvedRole,
    action,
    message,
    meta,
  });

  // 2. Identify notification recipients
  const notifyTo = notify?.to || 'none';
  if (notifyTo === 'none') {
    return;
  }

  const freelancerId = contractDoc?.freelancer?._id || contractDoc?.freelancer || null;
  const clientId = contractDoc?.client?._id || contractDoc?.client || null;

  let targetUserIds = [];

  switch (notifyTo) {
    case 'freelancer':
      if (freelancerId) targetUserIds.push(freelancerId);
      break;
    case 'client':
      // If client is not registered / not yet linked, skip
      if (clientId) targetUserIds.push(clientId);
      break;
    case 'both':
      if (freelancerId) targetUserIds.push(freelancerId);
      if (clientId) targetUserIds.push(clientId);
      break;
    case 'other':
      // The other party relative to actor
      if (actorId && freelancerId && actorId.toString() === freelancerId.toString()) {
        if (clientId) targetUserIds.push(clientId);
      } else {
        if (freelancerId) targetUserIds.push(freelancerId);
      }
      break;
    default:
      break;
  }

  if (targetUserIds.length > 0) {
    await notifyUsers({
      userIds: targetUserIds,
      type: action,
      message,
      contract: contractId,
      milestone: milestoneId,
      link: contractId ? `/contracts/${contractId}` : null,
      actorId: (resolvedRole === 'system' || notifyTo === 'both') ? null : actorId,
    });
  }
};

export default { recordEvent };
