/**
 * Convert a monetary amount into integer paise to avoid floating-point rounding drift.
 *
 * @param {number|string} amount
 * @returns {number}
 */
export const toPaise = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
};

/**
 * Convert integer paise back to major currency units (rupees).
 *
 * @param {number} paise
 * @returns {number}
 */
export const fromPaise = (paise) => {
  const num = Number(paise);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num) / 100;
};

/**
 * Sum an array of monetary amounts safely in integer paise.
 *
 * @param {Array<number|string>} amounts
 * @returns {number} Total in paise
 */
export const sumPaise = (amounts = []) => {
  return amounts.reduce((sum, val) => sum + toPaise(val), 0);
};

/**
 * Compare two monetary amounts for equality in integer paise.
 *
 * @param {number|string} a
 * @param {number|string} b
 * @returns {boolean}
 */
export const amountsEqual = (a, b) => toPaise(a) === toPaise(b);

/**
 * Compute non-negative remaining balance in paise.
 *
 * @param {number|string} totalAmount
 * @param {Array<number|string>} allocatedAmounts
 * @returns {number} Remaining paise
 */
export const remainingPaise = (totalAmount, allocatedAmounts = []) => {
  return Math.max(0, toPaise(totalAmount) - sumPaise(allocatedAmounts));
};

export default {
  toPaise,
  fromPaise,
  sumPaise,
  amountsEqual,
  remainingPaise,
};
