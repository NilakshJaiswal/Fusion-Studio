const cloudinary = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');

const FOLDER = 'ai-video-fusion';

const uploadBuffer = (buffer, resourceType, subfolder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder: `${FOLDER}/${subfolder}`,
        ...(resourceType === 'video' && { eager_async: false }),
      },
      (error, result) => {
        if (error) return reject(new ApiError(502, `Cloudinary upload failed: ${error.message}`));
        resolve({ url: result.secure_url, publicId: result.public_id, bytes: result.bytes || null });
      }
    );
    stream.end(buffer);
  });

const uploadImage = (buffer) => uploadBuffer(buffer, 'image', 'sources/images');
const uploadVideo = (buffer) => uploadBuffer(buffer, 'video', 'sources/videos');

const uploadFromUrl = async (remoteUrl) => {
  try {
    const result = await cloudinary.uploader.upload(remoteUrl, {
      resource_type: 'video',
      folder: `${FOLDER}/results`,
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      bytes: result.bytes || null,
      width: result.width || null,
      height: result.height || null,
    };
  } catch (err) {
    throw new ApiError(502, `Failed to re-host generated video: ${err.message}`);
  }
};

const deleteAsset = async (publicId, resourceType = 'image') => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    console.error(`[storage.service] failed to delete ${publicId}:`, err.message);
  }
};

module.exports = { uploadImage, uploadVideo, uploadFromUrl, deleteAsset };
