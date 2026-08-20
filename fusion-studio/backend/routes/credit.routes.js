const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getCreditSummary, getCreditHistory, getCreditUsage } = require('../controllers/credit.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', getCreditSummary);
router.get('/history', getCreditHistory);
router.get('/usage', getCreditUsage);

module.exports = router;
