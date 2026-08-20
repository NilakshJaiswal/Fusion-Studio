const express = require('express');
const { handleJvzooIpn } = require('../controllers/jvzoo.controller');

const router = express.Router();

// JVZoo posts application/x-www-form-urlencoded, not JSON — this route needs
// its own urlencoded parser, explicit rather than depending on global order.
router.post('/ipn', express.urlencoded({ extended: true }), handleJvzooIpn);

module.exports = router;
