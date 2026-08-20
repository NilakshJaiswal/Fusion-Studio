const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');

const IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/jpg', 'image/webp']);
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_AVATAR_BYTES = 10 * 1024 * 1024;

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (IMAGE_MIME.has(file.mimetype) && IMAGE_EXT.has(ext)) return cb(null, true);
    cb(new ApiError(415, 'Avatar must be JPG, PNG, or WEBP'));
  },
});

const uploadAvatar = uploader.single('avatar');

module.exports = { uploadAvatar };
