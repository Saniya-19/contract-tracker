import {
  MILESTONE_STATUSES,
  MILESTONE_TRANSITIONS,
  assertMilestoneTransition,
} from '../../src/utils/milestoneStateMachine.js';
import { ApiError } from '../../src/utils/ApiError.js';

describe('milestoneStateMachine', () => {
  const allStatuses = Object.values(MILESTONE_STATUSES);
  const allActions = [...new Set(MILESTONE_TRANSITIONS.map((t) => t.action))];

  test('allows every valid transition when called with the right role', () => {
    for (const rule of MILESTONE_TRANSITIONS) {
      const result = assertMilestoneTransition(
        { status: rule.from },
        rule.action,
        rule.allowedRole
      );
      expect(result).toEqual(rule);
    }
  });

  test('throws ApiError(403) when called by the wrong role', () => {
    for (const rule of MILESTONE_TRANSITIONS) {
      const wrongRole = rule.allowedRole === 'freelancer' ? 'client' : 'freelancer';
      expect(() =>
        assertMilestoneTransition({ status: rule.from }, rule.action, wrongRole)
      ).toThrow(ApiError);

      try {
        assertMilestoneTransition({ status: rule.from }, rule.action, wrongRole);
      } catch (err) {
        expect(err.statusCode).toBe(403);
      }
    }
  });

  test('throws ApiError(409) for every invalid status transition with the right role', () => {
    for (const action of allActions) {
      const actionRules = MILESTONE_TRANSITIONS.filter((t) => t.action === action);
      const allowedRole = actionRules[0].allowedRole;
      const validFromStatuses = actionRules.map((t) => t.from);

      for (const status of allStatuses) {
        if (!validFromStatuses.includes(status)) {
          expect(() =>
            assertMilestoneTransition({ status }, action, allowedRole)
          ).toThrow(ApiError);

          try {
            assertMilestoneTransition({ status }, action, allowedRole);
          } catch (err) {
            expect(err.statusCode).toBe(409);
          }
        }
      }
    }
  });

  test('throws ApiError(400) for an unknown milestone action', () => {
    try {
      assertMilestoneTransition({ status: 'pending' }, 'teleport', 'freelancer');
      throw new Error('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect(err.statusCode).toBe(400);
    }
  });
});
