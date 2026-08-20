const User = require('../models/User');
const storageService = require('../services/storage.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  const { name, company, email } = req.body;

  if (email && email !== user.email) {
    const exists = await User.findOne({ email, _id: { $ne: user._id } });
    if (exists) throw new ApiError(409, 'That email is already in use');
    user.email = email;
  }

  if (name !== undefined) user.name = name;
  if (company !== undefined) user.company = company;

  if (req.file) {
    const oldPublicId = user.avatarPublicId;
    const { url, publicId } = await storageService.uploadImage(req.file.buffer);
    user.avatar = url;
    user.avatarPublicId = publicId;
    if (oldPublicId) storageService.deleteAsset(oldPublicId, 'image');
  }

  await user.save();
  res.json({ success: true, message: 'Profile updated', user });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password +refreshTokens');
  if (!user) throw new ApiError(404, 'User not found');

  const matches = await user.matchPassword(currentPassword);
  if (!matches) throw new ApiError(401, 'Current password is incorrect');

  const sameAsOld = await user.matchPassword(newPassword);
  if (sameAsOld) throw new ApiError(400, 'New password must be different from the current one');

  user.password = newPassword;
  user.refreshTokens = [];
  await user.save();

  res.json({ success: true, message: 'Password changed successfully' });
});

module.exports = { updateProfile, changePassword };
