const User = require('../models/User');
const CreditHistory = require('../models/CreditHistory');
const ApiError = require('../utils/ApiError');

const spendCredits = async ({ userId, amount, reason, description = '', generationId = null }) => {
  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, credits: { $gte: amount } },
    { $inc: { credits: -amount } },
    { new: true }
  );
  if (!updatedUser) throw new ApiError(402, "You don't have enough credits.");

  let entry = null;
  try {
    entry = await CreditHistory.create({
      user: userId, type: 'debit', amount,
      previousBalance: updatedUser.credits + amount,
      balanceAfter: updatedUser.credits, reason, description, generation: generationId,
    });
  } catch (err) {
    console.error('[credit.service] ledger write failed after debit:', err.message);
  }
  return { user: updatedUser, entry };
};

const grantCredits = async ({ userId, amount, reason, description = '', generationId = null }) => {
  const updatedUser = await User.findByIdAndUpdate(userId, { $inc: { credits: amount } }, { new: true });
  if (!updatedUser) throw new ApiError(404, 'User not found');

  let entry = null;
  try {
    entry = await CreditHistory.create({
      user: userId, type: 'credit', amount,
      previousBalance: updatedUser.credits - amount,
      balanceAfter: updatedUser.credits, reason, description, generation: generationId,
    });
  } catch (err) {
    console.error('[credit.service] ledger write failed after grant:', err.message);
  }
  return { user: updatedUser, entry };
};

const refundCredits = async ({ userId, amount, generationId, description = 'Credits refunded' }) =>
  grantCredits({ userId, amount, reason: 'refund', description, generationId });

const deductForGeneration = async ({ userId, amount, generationId, description }) => {
  const updatedUser = await User.findByIdAndUpdate(userId, { $inc: { credits: -amount } }, { new: true });
  if (!updatedUser) throw new ApiError(404, 'User not found');

  const entry = await CreditHistory.create({
    user: userId, type: 'debit', amount,
    previousBalance: updatedUser.credits + amount,
    balanceAfter: updatedUser.credits,
    reason: 'generation',
    description: description || 'Video generation completed',
    generation: generationId,
  });

  return { user: updatedUser, entry };
};

/**
 * Revoke up to `amount` credits, NEVER taking the balance below zero.
 * Used by JVZoo refund/chargeback handling.
 *
 * Uses a MongoDB aggregation-pipeline update ($max/$subtract computed
 * server-side in one atomic operation) rather than read-then-write, so the
 * clamp is race-safe under concurrent requests — the balance itself can
 * never go negative regardless of timing, without needing a separate lock.
 *
 * Returns the ACTUAL amount revoked (which may be less than `amount` if the
 * user had already spent some or all of the credits being clawed back) —
 * this is what the caller records as creditsRevoked for the audit trail.
 */
const revokeCredits = async ({ userId, amount, reason = 'refund', description = 'Credits revoked', generationId = null }) => {
  if (amount <= 0) return { revokedAmount: 0, balanceAfter: null, entry: null };

  // findOneAndUpdate with a pipeline update + { new: false } atomically
  // performs the clamped subtraction AND returns the pre-update document in
  // a single round-trip — the actual mutation is guaranteed atomic even
  // though we derive the "before" balance from this same call.
  const beforeDoc = await User.findOneAndUpdate(
    { _id: userId },
    [{ $set: { credits: { $max: [0, { $subtract: ['$credits', amount] }] } } }],
    { new: false }
  );
  if (!beforeDoc) throw new ApiError(404, 'User not found');

  const revokedAmount = Math.min(amount, beforeDoc.credits);
  const balanceAfter = Math.max(0, beforeDoc.credits - amount);

  let entry = null;
  if (revokedAmount > 0) {
    try {
      entry = await CreditHistory.create({
        user: userId, type: 'debit', amount: revokedAmount,
        previousBalance: beforeDoc.credits, balanceAfter,
        reason, description, generation: generationId,
      });
    } catch (err) {
      console.error('[credit.service] ledger write failed after revoke:', err.message);
    }
  }

  return { revokedAmount, balanceAfter, entry };
};

module.exports = { spendCredits, grantCredits, refundCredits, deductForGeneration, revokeCredits };
