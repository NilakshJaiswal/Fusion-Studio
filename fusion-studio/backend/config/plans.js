const SUBSCRIPTION_PLANS = {
  BASIC: {
    id: 'BASIC', name: 'Basic', price: 19, interval: 'month', credits: 2000,
    billingType: 'subscription', stripePriceId: process.env.STRIPE_PRICE_BASIC || null,
    icon: 'sparkles',
    features: ['2,000 credits / month', '10 video generations', 'Standard queue priority', 'Community support'],
  },
  PRO: {
    id: 'PRO', name: 'Pro', price: 49, interval: 'month', credits: 6000,
    billingType: 'subscription', stripePriceId: process.env.STRIPE_PRICE_PRO || null,
    icon: 'zap',
    features: ['6,000 credits / month', '30 video generations', 'Priority queue', 'Email support', 'Full generation history'],
  },
  STUDIO: {
    id: 'STUDIO', name: 'Creator Studio', price: 79, interval: 'month', credits: 12000,
    billingType: 'subscription', stripePriceId: process.env.STRIPE_PRICE_STUDIO || null,
    icon: 'user',
    features: ['12,000 credits / month', '60 video generations', 'Higher queue priority', 'Priority support', 'Early access to new models'],
  },
  AGENCY: {
    id: 'AGENCY', name: 'Agency', price: 149, interval: 'month', credits: 30000,
    billingType: 'subscription', stripePriceId: process.env.STRIPE_PRICE_AGENCY || null,
    icon: 'briefcase',
    features: ['30,000 credits / month', '150 video generations', 'Highest queue priority', 'Dedicated support', 'Team seats (coming soon)'],
  },
};

const CREDIT_BUNDLES = {
  VALUE_BUNDLE: {
    id: 'VALUE_BUNDLE', name: 'Value Bundle', price: 99, credits: 10000,
    billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_VALUE_BUNDLE || null,
    art: 'gift-blue',
  },
  MEGA_BUNDLE: {
    id: 'MEGA_BUNDLE', name: 'Mega Bundle', price: 199, credits: 25000,
    billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_MEGA_BUNDLE || null,
    art: 'gift-pink',
  },
};

const CREDIT_PACKS = {
  PACK_1K: { id: 'PACK_1K', name: '1K Credits', price: 9, credits: 1000, billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_PACK_1K || null },
  PACK_2K: { id: 'PACK_2K', name: '2K Credits', price: 17, credits: 2000, billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_PACK_2K || null },
  PACK_5K: { id: 'PACK_5K', name: '5K Credits', price: 39, credits: 5000, billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_PACK_5K || null },
  PACK_10K: { id: 'PACK_10K', name: '10K Credits', price: 69, credits: 10000, billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_PACK_10K || null },
  PACK_25K: { id: 'PACK_25K', name: '25K Credits', price: 149, credits: 25000, billingType: 'onetime', stripePriceId: process.env.STRIPE_PRICE_PACK_25K || null },
};

const ALL_ITEMS = { ...SUBSCRIPTION_PLANS, ...CREDIT_BUNDLES, ...CREDIT_PACKS };

const getItem = (id) => ALL_ITEMS[id] || null;

module.exports = { SUBSCRIPTION_PLANS, CREDIT_BUNDLES, CREDIT_PACKS, getItem };
