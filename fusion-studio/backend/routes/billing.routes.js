const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getPlans, createCheckout, handleWebhook } = require('../controllers/billing.controller');

const router = express.Router();

router.get('/plans', getPlans);
router.post('/webhook', handleWebhook);
router.post('/checkout', requireAuth, createCheckout);

module.exports = router;
