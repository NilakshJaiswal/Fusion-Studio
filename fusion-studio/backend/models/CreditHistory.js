const mongoose = require('mongoose');

const creditHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['debit', 'credit'], required: true },
    amount: { type: Number, required: true, min: [0, 'Amount cannot be negative'] },
    previousBalance: { type: Number, required: true, min: 0 },
    balanceAfter: { type: Number, required: true, min: 0 },
    reason: {
      type: String,
      enum: ['signup_bonus', 'generation', 'purchase', 'referral', 'daily_bonus', 'coupon', 'refund', 'chargeback', 'admin_adjustment'],
      required: true,
    },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    generation: { type: mongoose.Schema.Types.ObjectId, ref: 'VideoGeneration', default: null },
  },
  { timestamps: true }
);

creditHistorySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('CreditHistory', creditHistorySchema);
