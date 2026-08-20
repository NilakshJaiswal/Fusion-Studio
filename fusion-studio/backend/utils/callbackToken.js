const crypto = require('crypto');

const MAX_CALLBACK_AGE_MS = 48 * 60 * 60 * 1000;

const sign = (generationId, ts) =>
  crypto.createHmac('sha256', process.env.KIE_CALLBACK_SECRET).update(`${generationId}:${ts}`).digest('hex');

const buildCallbackUrl = (serverUrl, generationId) => {
  const ts = Date.now().toString();
  const sig = sign(generationId, ts);
  const encodedId = encodeURIComponent(generationId);
  const params = new URLSearchParams({ ts, sig });
  return `${serverUrl}/api/generations/callback/${encodedId}?${params.toString()}`;
};

const verifyCallback = (generationId, ts, sig) => {
  if (!ts || !sig || !generationId) return false;
  const age = Date.now() - Number(ts);
  if (!Number.isFinite(age) || age < 0 || age > MAX_CALLBACK_AGE_MS) return false;
  const expected = sign(generationId, ts);
  const a = Buffer.from(expected);
  const b = Buffer.from(sig);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

module.exports = { buildCallbackUrl, verifyCallback };
