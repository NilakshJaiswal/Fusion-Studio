const mongoose = require('mongoose');

/**
 * One row per JVZoo EVENT (not per purchase) — a SALE, its later RFND, and
 * its later CGBK are three separate rows that share the same `receipt`
 * (JVZoo's ctransreceipt stays constant across the lifecycle of one
 * transaction) but differ by `transactionType`. The compound unique index
 * below is what makes idempotency correct: it lets these three linked events
 * coexist as distinct audit rows while still rejecting a genuine duplicate
 * delivery of the SAME event (same receipt + same type) at the database
 * level, atomically, even under concurrent requests.
 *
 * NOTE on the receipt-persists-across-lifecycle assumption: this matches
 * common JVZoo vendor-integration practice for correlating a refund/
 * chargeback back to its original sale, but I could not confirm it against
 * JVZoo's own official documentation with full certainty. If your first real
 * RFND/CGBK test shows a DIFFERENT receipt value than the original SALE,
 * tell me and I will adjust the original-transaction lookup accordingly —
 * flagged explicitly rather than silently assumed as fact.
 */
const jvzooTransactionSchema = new mongoose.Schema(
  {
    receipt: { type: String, required: true, index: true }, // ctransreceipt — no longer unique alone, see compound index below
    transactionType: { type: String, required: true, index: true }, // ctransaction: SALE | BILL | RFND | CGBK | CANCEL-REBILL | INSF

    productId: { type: String, required: true },  // cproditem
    itemId: { type: String, default: null },       // resolved catalog id from jvzoo.js

    buyerEmail: { type: String, default: null },
    amount: { type: String, default: null },        // ctransamount, kept as string as JVZoo sends it
    currency: { type: String, default: null },      // ctranscurrency, when present

    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    matchedBy: { type: String, enum: ['internal_id', 'email', 'none'], default: 'none' },

    // Raw value read from the configured internal-ID passthrough field, kept
    // even when unmatched — this is what lets manual reconciliation actually
    // find the right account later without re-parsing rawPayload by hand.
    internalUserIdRaw: { type: String, default: null },

    // How much this specific event granted or revoked. For a SALE/BILL,
    // creditsGranted is set; for RFND/CGBK, creditsRevoked is set.
    creditsGranted: { type: Number, default: 0 },
    creditsRevoked: { type: Number, default: 0 },

    // Links a RFND/CGBK row back to the SALE/BILL row it reverses.
    originalTransaction: { type: mongoose.Schema.Types.ObjectId, ref: 'JvzooTransaction', default: null },

    status: {
      type: String,
      enum: [
        'matched_processed',       // credits granted/revoked successfully, user identified
        'requires_reconciliation', // could not confidently identify user or product — no credit action taken
        'duplicate',                // same event already processed (defense-in-depth beyond the unique index)
        'already_revoked',          // a RFND/CGBK arrived for a purchase whose credits were already fully revoked
        'ignored_type',             // a transaction type we deliberately take no credit action on
        'refunded',                  // the ORIGINAL SALE/BILL row, after a linked RFND fully or partially revoked it
        'chargebacked',              // the ORIGINAL SALE/BILL row, after a linked CGBK reversed it
      ],
      default: 'requires_reconciliation',
    },
    reconciliationNotes: { type: String, default: null },

    // Kept for backward compatibility with the original field — true only
    // when status is 'matched_processed'.
    processed: { type: Boolean, default: false },

    rawPayload: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

// The real idempotency guard. Enforced by MongoDB itself, so it is safe
// against two simultaneous requests for the same event — one insert wins,
// the other throws a duplicate-key error (E11000), which the controller
// catches and treats as "already being handled, acknowledge and stop."
jvzooTransactionSchema.index({ receipt: 1, transactionType: 1 }, { unique: true });

jvzooTransactionSchema.index({ status: 1, createdAt: -1 }); // fast "needs reconciliation" queries
jvzooTransactionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('JvzooTransaction', jvzooTransactionSchema);
