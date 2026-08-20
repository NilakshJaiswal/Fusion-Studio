const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');

const storage = multer.memoryStorage();

const IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/jpg', 'image/webp']);
const VIDEO_MIME = new Set(['video/mp4', 'video/quicktime', 'video/x-matroska', 'video/x-msvideo']);
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const VIDEO_EXT = new Set(['.mp4', '.mov', '.mkv', '.avi']);

const MB = 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * MB;
const MAX_VIDEO_BYTES = 100 * MB;

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.fieldname === 'image') {
    if (IMAGE_MIME.has(file.mimetype) && IMAGE_EXT.has(ext)) return cb(null, true);
    return cb(new ApiError(415, 'Image must be JPG, PNG, or WEBP'));
  }
  if (file.fieldname === 'video') {
    if (VIDEO_MIME.has(file.mimetype) && VIDEO_EXT.has(ext)) return cb(null, true);
    return cb(new ApiError(415, 'Video must be MP4, MOV, MKV, or AVI'));
  }
  return cb(new ApiError(400, `Unexpected upload field: ${file.fieldname}`));
};

const uploader = multer({ storage, fileFilter, limits: { fileSize: MAX_VIDEO_BYTES, files: 2 } });

const uploadGenerationFiles = uploader.fields([
  { name: 'image', maxCount: 1 },
  { name: 'video', maxCount: 1 },
]);

const validateGenerationUpload = (req, res, next) => {
  const image = req.files?.image?.[0];
  const video = req.files?.video?.[0];
  if (!image) return next(new ApiError(400, 'An image file is required'));
  if (!video) return next(new ApiError(400, 'A video file is required'));
  if (image.size > MAX_IMAGE_BYTES) return next(new ApiError(413, 'Image exceeds the 10MB limit'));
  next();
};

module.exports = { uploadGenerationFiles, validateGenerationUpload };
