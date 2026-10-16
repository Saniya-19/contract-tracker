import { ActivityLog } from '../models/ActivityLog.js';

/**
 * Write a single activity log entry for a contract event.
 *
 * This function is intentionally fire-and-forget safe: if writing the log
 * fails for any reason (DB down, validation error, etc.) the error is caught
 * and printed to console.error so that the MAIN request always succeeds.
 *
 * @param {object} params
 * @param {string|mongoose.Types.ObjectId} params.contract  - Contract ID
 * @param {string|mongoose.Types.ObjectId} [params.milestone] - Milestone ID (optional)
 * @param {string|mongoose.Types.ObjectId} params.actor     - User ID who performed the action
 * @param {'freelancer'|'client'|'system'}  params.actorRole
 * @param {string} params.action  - One of the ACTION constants
 * @param {string} params.message - Human-readable description (max 300 chars)
 * @param {object} [params.meta]  - Small useful metadata (amounts, statuses…)
 * @returns {Promise<void>}
 */
export const logActivity = async ({
  contract,
  milestone = null,
  actor,
  actorRole,
  action,
  message,
  meta = null,
}) => {
  try {
    await ActivityLog.create({
      contract,
      milestone,
      actor,
      actorRole,
      action,
      message,
      meta,
    });
  } catch (err) {
    // Do NOT re-throw — the main request must not fail because of a log write.
    console.error('[activityService] Failed to write activity log:', err.message);
  }
};

export default { logActivity };
