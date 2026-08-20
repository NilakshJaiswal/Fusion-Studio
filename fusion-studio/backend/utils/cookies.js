const isProd = process.env.NODE_ENV === 'production';
const refreshCookieName = 'refreshToken';

const buildRefreshCookieOptions = (rememberMe = true) => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: rememberMe ? 7 * 24 * 60 * 60 * 1000 : undefined,
});

module.exports = { refreshCookieName, buildRefreshCookieOptions };
