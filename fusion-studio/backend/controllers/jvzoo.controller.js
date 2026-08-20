const mongoose = require('mongoose');
const User = require('../models/User');
const JvzooTransaction = require('../models/JvzooTransaction');
const { verifyJvzooIpn } = require('../utils/jvzooVerify'); // UNCHANGED — existing signature verification, preserved as-is
const { mapProductToItem } = require('../config/jvzoo');
const { getItem } = require('../config/plans');
const { grantCredits, revokeCredits } = require('../services/credit.service');
const asyncHandler = require('../utils/asyncHandler');

// Transaction types that grant credits vs. reverse them. Everything else
// (INSF, CANCEL-REBILL, etc.) is logged but takes no credit action.
const GRANT_TYPES = new Set(['SALE', 'BILL']);
const REVOKE_TYPES = new Set(['RFND', 'CGBK']);

// Name of the IPN field expected to carry FusionStudio's internal user _id,
// passed through via JVZoo's buy-button custom-tracking mechanism. NOT
// hardcoded to a guessed value — must be confirmed from your actual JVZoo
// buy-button configuration and set here. Until set, internal-ID matching is
// skipped entirely and the flow falls through to email matching.
const INTERNAL_ID_FIELD = process.env.JVZOO_INTERNAL_ID_FIELD || null;

/**
 * Identify the FusionStudio user for this IPN event.
 * Order, per spec: internal ID first, email only as fallback.
 * Never guesses — returns { user: null, matchedBy: 'none' } if uncertain.
 */
const identifyUser = async (body) => {
  if (INTERNAL_ID_FIELD && body[INTERNAL_ID_FIELD]) {
    const raw = String(body[INTERNAL_ID_FIELD]).trim();
    if (mongoose.Types.ObjectId.isValid(raw)) {
      const user = await User.findById(raw);
      if (user) return { user, matchedBy: 'internal_id', raw };
    }
    // Field was present but invalid/unmatched — still fall through to email,
    // but keep the raw value for the audit record either way.
    const email = (body.ccustemail || '').toLowerCase().trim();
    const byEmail = email ? await User.findOne({ email }) : null;
    return { user: byEmail, matchedBy: byEmail ? 'email' : 'none', raw };
  }

  const email = (body.ccustemail || '').toLowerCase().trim();
  const byEmail = email ? await User.findOne({ email }) : null;
  return { user: byEmail, matchedBy: byEmail ? 'email' : 'none', raw: null };
};

/**
 * POST /api/jvzoo/ipn   (PUBLIC — JVZoo posts here, not a browser)
 * Must respond fast with plain 200 OK. The cverify signature IS the entire
 * trust mechanism — verification happens before anything else, unchanged
 * from the original implementation.
 */
const handleJvzooIpn = asyncHandler(async (req, res) => {
  const body = req.body;

  if (!body || !body.ctransaction) {
    return res.status(400).send('Missing ctransaction');
  }

  const secretKey = process.env.JVZOO_SECRET_KEY;
  if (!secretKey) {
    console.error('[jvzoo] JVZOO_SECRET_KEY not configured — rejecting all IPNs.');
    return res.status(503).send('Not configured');
  }

  if (!verifyJvzooIpn(body, secretKey)) {
    console.error('[jvzoo] Signature verification FAILED', { productId: body.cproditem, receipt: body.ctransreceipt });
    return res.status(403).send('Invalid signature');
  }

  const receipt = body.ctransreceipt;
  const transactionType = body.ctransaction;
  const productId = body.cproditem;
  const buyerEmail = (body.ccustemail || '').toLowerCase().trim();

  const { user, matchedBy, raw: internalUserIdRaw } = await identifyUser(body);

  const itemId = mapProductToItem(productId);
  const item = itemId ? getItem(itemId) : null;

  // ── Atomic idempotency claim ──────────────────────────────────────────
  // A single insert guarded by the (receipt, transactionType) unique index.
  // If two IPNs for the SAME event arrive at the same time, only one insert
  // succeeds — MongoDB itself is the lock, so this is safe under real
  // concurrency, not just sequential re-delivery.
  let txn;
  try {
    txn = await JvzooTransaction.create({
      receipt, transactionType, productId, itemId,
      buyerEmail, amount: body.ctransamount || null, currency: body.ctranscurrency || null,
      user: user ? user._id : null, matchedBy, internalUserIdRaw,
      rawPayload: body,
    });
  } catch (err) {
    if (err.code === 11000) {
      console.log(`[jvzoo] Duplicate IPN for ${receipt}:${transactionType} — already being handled, acknowledging.`);
      return res.status(200).send('OK');
    }
    throw err;
  }

  // ── Unknown product ────────────────────────────────────────────────────
  if (!item) {
    txn.status = 'requires_reconciliation';
    txn.reconciliationNotes = `No catalog mapping for JVZoo product ${productId}`;
    await txn.save();
    console.warn(`[jvzoo] ${txn.reconciliationNotes} (receipt ${receipt})`);
    return res.status(200).send('OK');
  }

  // ── Types we take no credit action on ─────────────────────────────────
  if (!GRANT_TYPES.has(transactionType) && !REVOKE_TYPES.has(transactionType)) {
    txn.status = 'ignored_type';
    await txn.save();
    console.log(`[jvzoo] Transaction type ${transactionType} for ${receipt} — logged, no credit action.`);
    return res.status(200).send('OK');
  }

  // ── SALE / BILL: grant credits ─────────────────────────────────────────
  if (GRANT_TYPES.has(transactionType)) {
    if (!user) {
      txn.status = 'requires_reconciliation';
      txn.reconciliationNotes = `Could not identify a FusionStudio user (matchedBy=${matchedBy}). Buyer email: ${buyerEmail || 'none provided'}.`;
      await txn.save();
      console.warn(`[jvzoo] ${txn.reconciliationNotes} — receipt ${receipt}, credits NOT granted.`);
      return res.status(200).send('OK');
    }

    await grantCredits({
      userId: user._id, amount: item.credits, reason: 'purchase',
      description: `${item.name} — purchased via JVZoo (receipt ${receipt})`,
    });

    txn.creditsGranted = item.credits;
    txn.status = 'matched_processed';
    txn.processed = true;
    await txn.save();

    console.log(`[jvzoo] Granted ${item.credits} credits to ${user.email} for ${item.name} (receipt ${receipt}, matched by ${matchedBy})`);
    return res.status(200).send('OK');
  }

  // ── RFND / CGBK: revoke unspent credits from the original purchase ─────
  // Broadened beyond just 'matched_processed': after a first partial reversal
  // the original row's status becomes 'refunded'/'chargebacked', but a SECOND
  // reversal event (e.g. a chargeback filed after an earlier refund) must
  // still be able to find it — otherwise this lookup would wrongly report
  // "no original found" instead of correctly detecting already-revoked.
  const original = await JvzooTransaction.findOne({
    receipt, transactionType: { $in: ['SALE', 'BILL'] },
    status: { $in: ['matched_processed', 'refunded', 'chargebacked'] },
  });

  if (!original || !original.user) {
    txn.status = 'requires_reconciliation';
    txn.reconciliationNotes = original
      ? 'Original purchase found but had no matched user — nothing to revoke automatically.'
      : `No matching original SALE/BILL found for receipt ${receipt}.`;
    await txn.save();
    console.warn(`[jvzoo] ${txn.reconciliationNotes} (${transactionType}, receipt ${receipt})`);
    return res.status(200).send('OK');
  }

  if (original.creditsRevoked >= original.creditsGranted) {
    // Already fully clawed back by an earlier RFND or CGBK on this same
    // purchase — never revoke twice, even if this is a legitimately distinct
    // second event (e.g. a chargeback filed after a refund was already given).
    txn.status = 'already_revoked';
    txn.user = original.user;
    txn.reconciliationNotes = 'Original purchase credits were already fully revoked by a prior event.';
    await txn.save();
    console.log(`[jvzoo] ${transactionType} for receipt ${receipt} — credits already fully revoked, no further action.`);
    return res.status(200).send('OK');
  }

  const remainingToRevoke = original.creditsGranted - original.creditsRevoked;
  const reason = transactionType === 'CGBK' ? 'chargeback' : 'refund';

  const { revokedAmount } = await revokeCredits({
    userId: original.user, amount: remainingToRevoke, reason,
    description: `${item.name} ${transactionType === 'CGBK' ? 'chargeback' : 'refund'} — receipt ${receipt}`,
  });

  original.creditsRevoked = (original.creditsRevoked || 0) + revokedAmount;
  original.status = transactionType === 'CGBK' ? 'chargebacked' : 'refunded';
  await original.save();

  txn.user = original.user;
  txn.matchedBy = original.matchedBy; // provenance of the ORIGINAL purchase's match, not re-derived from this event
  txn.originalTransaction = original._id;
  txn.creditsRevoked = revokedAmount;
  txn.status = 'matched_processed';
  txn.processed = true;
  await txn.save();

  if (transactionType === 'CGBK') {
    console.error(`[jvzoo] CHARGEBACK — receipt ${receipt}, user ${original.user}, revoked ${revokedAmount} credits. Flagged for review.`);
  } else {
    console.log(`[jvzoo] Refund processed — receipt ${receipt}, user ${original.user}, revoked ${revokedAmount} credits.`);
  }

  res.status(200).send('OK');
});

module.exports = { handleJvzooIpn };
