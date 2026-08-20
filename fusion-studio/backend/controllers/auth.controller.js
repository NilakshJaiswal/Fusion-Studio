const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/token');
const { refreshCookieName, buildRefreshCookieOptions } = require('../utils/cookies');
const { resetPasswordEmail } = require('../utils/emailTemplates');
const { sendMail, isConfigured } = require('../services/mailer.service');

const issueTokens = async (user, res, rememberMe = true) => {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);
  user.refreshTokens.push(refreshToken);
  if (user.refreshTokens.length > 5) user.refreshTokens = user.refreshTokens.slice(-5);
  await user.save();
  res.cookie(refreshCookieName, refreshToken, buildRefreshCookieOptions(rememberMe));
  return accessToken;
};

const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'An account with that email already exists');

  const user = await User.create({ name, email, password });
  const accessToken = await issueTokens(user, res, true);
  res.status(201).json({ success: true, message: 'Account created successfully', accessToken, user });
});

const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = false } = req.body;
  const user = await User.findOne({ email }).select('+password +refreshTokens');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password');

  user.lastLogin = new Date();
  const accessToken = await issueTokens(user, res, rememberMe);
  res.json({ success: true, message: 'Logged in successfully', accessToken, user });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies[refreshCookieName];
  if (!token) throw new ApiError(401, 'No refresh token provided');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id).select('+refreshTokens');
  if (!user || !user.refreshTokens.includes(token)) throw new ApiError(401, 'Refresh token is no longer valid');

  user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
  const accessToken = await issueTokens(user, res, true);
  res.json({ success: true, accessToken, user });
});

const logout = asyncHandler(async (req, res) => {
  const token = req.cookies[refreshCookieName];
  if (token) {
    try {
      const decoded = verifyRefreshToken(token);
      const user = await User.findById(decoded.id).select('+refreshTokens');
      if (user) {
        user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
        await user.save();
      }
    } catch (_) { /* already invalid */ }
  }
  res.clearCookie(refreshCookieName, buildRefreshCookieOptions(true));
  res.json({ success: true, message: 'Logged out successfully' });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.json({ success: true, message: 'If that email exists, a reset link has been sent' });
  }

  const rawToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

  try {
    const mail = resetPasswordEmail({ name: user.name, resetUrl });
    await sendMail({ to: user.email, ...mail });
  } catch (err) {
    console.error('[forgotPassword] email send failed:', err.message);
  }

  const payload = { success: true, message: 'If that email exists, a reset link has been sent' };
  if (process.env.NODE_ENV !== 'production' && !isConfigured()) payload.resetUrl = resetUrl;
  res.json(payload);
});

const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+password +refreshTokens');

  if (!user) throw new ApiError(400, 'Reset token is invalid or has expired');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.refreshTokens = [];

  const accessToken = await issueTokens(user, res, true);
  res.json({ success: true, message: 'Password reset successfully', accessToken, user });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = { signup, login, refresh, logout, forgotPassword, resetPassword, getMe };
