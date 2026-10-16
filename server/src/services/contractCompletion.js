import { Contract } from '../models/Contract.js';
import { Milestone } from '../models/Milestone.js';
import { assertTransition } from '../utils/contractStateMachine.js';
import ACTION from '../utils/activityActions.js';
import { recordEvent } from './eventService.js';

/**
 * Checks if all milestones belonging to the given contract are "paid".
 * If so, automatically transitions the contract from "active" to "completed",
 * sets completedAt timestamp, persists the update, and records the completion event.
 *
 * @param {string|mongoose.Types.ObjectId} contractId - ID of the contract to check
 * @param {object} [actorUser] - The client user who triggered the final payment
 * @returns {Promise<Contract|null>} The updated contract if transitioned, or null/existing contract
 */
export const checkAndCompleteContract = async (contractId, actorUser = null) => {
  const milestones = await Milestone.find({ contract: contractId });

  // A contract with no milestones cannot be automatically completed
  if (!milestones || milestones.length === 0) {
    return null;
  }

  // Check if every milestone is in "paid" status
  const allPaid = milestones.every((milestone) => milestone.status === 'paid');
  if (!allPaid) {
    return null;
  }

  const contract = await Contract.findById(contractId);
  if (!contract) {
    return null;
  }

  // Only transition if the contract is currently "active"
  if (contract.status === 'active') {
    assertTransition(contract.status, 'completed');

    contract.status = 'completed';
    contract.completedAt = new Date();
    await contract.save();

    const actor = actorUser || contract.client;
    await recordEvent({
      action: ACTION.CONTRACT_COMPLETED,
      contractDoc: contract,
      actor,
      actorRole: 'system',
      message: `Contract "${contract.title}" was completed`,
      meta: {
        totalAmount: contract.totalAmount,
        currency: contract.currency,
      },
      notify: { to: 'both' },
    });
  }

  return contract;
};

export default {
  checkAndCompleteContract,
};
