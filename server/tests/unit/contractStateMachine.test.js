import {
  CONTRACT_STATUSES,
  CONTRACT_TRANSITIONS,
  assertTransition,
} from '../../src/utils/contractStateMachine.js';
import { ApiError } from '../../src/utils/ApiError.js';

describe('contractStateMachine', () => {
  const allStatuses = Object.values(CONTRACT_STATUSES);

  test('allows every valid transition defined in CONTRACT_TRANSITIONS', () => {
    for (const [from, allowedTargets] of Object.entries(CONTRACT_TRANSITIONS)) {
      for (const to of allowedTargets) {
        expect(() => assertTransition(from, to)).not.toThrow();
      }
    }
  });

  test('throws ApiError(409) for every invalid transition including terminal states', () => {
    for (const from of allStatuses) {
      const allowedTargets = CONTRACT_TRANSITIONS[from] || [];
      for (const to of allStatuses) {
        if (!allowedTargets.includes(to)) {
          expect(() => assertTransition(from, to)).toThrow(ApiError);
          try {
            assertTransition(from, to);
          } catch (err) {
            expect(err.statusCode).toBe(409);
            expect(err.message).toMatch(`Cannot change contract from ${from} to ${to}`);
          }
        }
      }
    }
  });

  test('throws ApiError(409) for unknown source or target status', () => {
    expect(() => assertTransition('unknown', 'active')).toThrow(ApiError);
    try {
      assertTransition('unknown', 'active');
    } catch (err) {
      expect(err.statusCode).toBe(409);
    }
  });
});
