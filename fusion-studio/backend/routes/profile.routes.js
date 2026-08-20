const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/avatarUpload');
const validate = require('../middleware/validate');
const { updateProfileRules, changePasswordRules } = require('../validators/profile.validators');
const { updateProfile, changePassword } = require('../controllers/profile.controller');

const router = express.Router();

router.use(requireAuth);
router.patch('/', uploadAvatar, updateProfileRules, validate, updateProfile);
router.patch('/password', changePasswordRules, validate, changePassword);

module.exports = router;
