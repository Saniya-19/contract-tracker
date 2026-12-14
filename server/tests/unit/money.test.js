import {
  toPaise,
  fromPaise,
  sumPaise,
  amountsEqual,
  remainingPaise,
} from '../../src/utils/money.js';

describe('money (paise-based arithmetic helpers)', () => {
  test('compares 0.1 + 0.2 accurately against 0.3 in paise', () => {
    const sum = sumPaise([0.1, 0.2]);
    expect(sum).toBe(30);
    expect(fromPaise(sum)).toBe(0.3);
    expect(amountsEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(sum === toPaise(0.3)).toBe(true);
  });

  test('handles multi-part milestone splits without floating-point drift', () => {
    const parts = [3333.33, 3333.33, 3333.34];
    expect(sumPaise(parts)).toBe(1000000);
    expect(sumPaise(parts) === toPaise(10000)).toBe(true);
    expect(remainingPaise(10000, parts)).toBe(0);
  });

  test('computes remaining paise and clamps negative remainder to 0', () => {
    expect(remainingPaise(500, [199.99, 100.01])).toBe(20000);
    expect(remainingPaise(100, [150])).toBe(0);
  });

  test('handles invalid or non-finite inputs safely', () => {
    expect(toPaise(NaN)).toBe(0);
    expect(toPaise(undefined)).toBe(0);
    expect(fromPaise(Infinity)).toBe(0);
  });
});
