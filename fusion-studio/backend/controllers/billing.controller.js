const { SUBSCRIPTION_PLANS, CREDIT_BUNDLES, CREDIT_PACKS, getItem } = require('../config/plans');
const { grantCredits } = require('../services/credit.service');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const stripeEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

const getPlans = asyncHandler(async (req, res) => {
  const strip = ({ stripePriceId, ...safe }) => safe;
  res.json({
    success: true,
    plans: Object.values(SUBSCRIPTION_PLANS).map(strip),
    bundles: Object.values(CREDIT_BUNDLES).map(strip),
    packs: Object.values(CREDIT_PACKS).map(strip),
    checkoutEnabled: stripeEnabled(),
  });
});

const createCheckout = asyncHandler(async (req, res) => {
  const item = getItem(req.body.itemId);
  if (!item) throw new ApiError(400, 'Choose a valid plan, bundle, or credit pack');
  if (!stripeEnabled()) throw new ApiError(503, 'Billing is not enabled yet. Please check back soon.');

  // Stripe integration point:
  // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  // const session = await stripe.checkout.sessions.create({
  //   mode: item.billingType === 'subscription' ? 'subscription' : 'payment',
  //   line_items: [{ price: item.stripePriceId, quantity: 1 }],
  //   customer_email: req.user.email,
  //   client_reference_id: String(req.user._id),
  //   success_url: `${process.env.CLIENT_URL}/credits?upgraded=1`,
  //   cancel_url: `${process.env.CLIENT_URL}/upgrade`,
  //   metadata: { itemId: item.id },
  // });
  // return res.json({ success: true, url: session.url });

  throw new ApiError(503, 'Billing is not enabled yet.');
});

const fulfillSubscription = async (userId, plan) => {
  const user = await User.findById(userId);
  if (!user) return;

  user.subscription = {
    plan: plan.id, status: 'active', startedAt: new Date(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  };
  await user.save();

  await grantCredits({
    userId, amount: plan.credits, reason: 'purchase',
    description: `${plan.name} plan — ${plan.credits.toLocaleString()} credits`,
  });
};

const fulfillOneTime = async (userId, item) => {
  await grantCredits({
    userId, amount: item.credits, reason: 'purchase',
    description: `${item.name} — ${item.credits.toLocaleString()} credits`,
  });
};

const handleWebhook = asyncHandler(async (req, res) => {
  if (!stripeEnabled()) return res.status(503).end();

  // Stripe webhook verification (requires raw body middleware):
  // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  // let event;
  // try {
  //   event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  // } catch (err) {
  //   throw new ApiError(400, `Webhook signature verification failed: ${err.message}`);
  // }
  // if (event.type === 'checkout.session.completed') {
  //   const session = event.data.object;
  //   const item = getItem(session.metadata.itemId);
  //   if (session.client_reference_id && item) {
  //     if (item.billingType === 'subscription') await fulfillSubscription(session.client_reference_id, item);
  //     else await fulfillOneTime(session.client_reference_id, item);
  //   }
  // }

  res.json({ received: true });
});

module.exports = { getPlans, createCheckout, handleWebhook, fulfillSubscription, fulfillOneTime };
