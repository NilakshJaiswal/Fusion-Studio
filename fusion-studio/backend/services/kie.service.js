const axios = require('axios');
const ApiError = require('../utils/ApiError');
const { KIE_MODELS, isValidGenerationType } = require('../config/kieModels');

const KIE_BASE = process.env.KIE_API_URL || 'https://api.kie.ai';

const kie = axios.create({
  baseURL: KIE_BASE,
  timeout: Number(process.env.KIE_API_TIMEOUT_MS) || 30000,
  headers: {
    Authorization: `Bearer ${process.env.KIE_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const createTask = async ({ generationType, imageUrl, videoUrl, prompt = '', resolution, callBackUrl }) => {
  if (!isValidGenerationType(generationType)) {
    throw new ApiError(400, `Unsupported generation type: ${generationType}`);
  }
  const { kieModel, buildInput } = KIE_MODELS[generationType];

  const body = {
    model: kieModel,
    ...(callBackUrl && { callBackUrl }),
    input: buildInput({ imageUrl, videoUrl, prompt, resolution }),
  };

  let res;
  try {
    res = await kie.post('/api/v1/jobs/createTask', body);
  } catch (err) {
    if (err.response?.status === 429) {
      throw new ApiError(429, 'Generation service is busy, please try again in a moment.');
    }
    const msg = err.response?.data?.msg || err.message;
    throw new ApiError(502, `Failed to start generation: ${msg}`);
  }

  if (res.data?.code !== 200 || !res.data?.data?.taskId) {
    throw new ApiError(502, `KIE rejected the task: ${res.data?.msg || 'unknown error'}`);
  }

  return res.data.data.taskId;
};

const getTaskStatus = async (taskId) => {
  let res;
  try {
    res = await kie.get('/api/v1/jobs/recordInfo', { params: { taskId } });
  } catch (err) {
    const msg = err.response?.data?.msg || err.message;
    throw new ApiError(502, `Failed to fetch task status: ${msg}`);
  }

  const data = res.data?.data;
  if (!data) throw new ApiError(502, 'Malformed status response from generation service');

  const { state, resultJson, failMsg } = data;

  let resultUrls = null;
  if (state === 'success' && resultJson) {
    try {
      resultUrls = JSON.parse(resultJson).resultUrls || null;
    } catch (_) {
      throw new ApiError(502, 'Could not parse generation result');
    }
  }

  return { state, resultUrls, failMsg: failMsg || null };
};

const pollUntilComplete = async (taskId, { maxAttempts = 40, baseDelay = 5000, maxDelay = 15000 } = {}) => {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { state, resultUrls, failMsg } = await getTaskStatus(taskId);
    if (state === 'success') {
      if (!resultUrls || !resultUrls.length) throw new ApiError(502, 'Generation completed but returned no video');
      return resultUrls[0];
    }
    if (state === 'fail') throw new ApiError(422, failMsg || 'Generation failed');
    const delay = Math.min(baseDelay + attempt * 1000, maxDelay);
    await sleep(delay);
  }
  throw new ApiError(504, 'Generation timed out. Please check history shortly — it may still complete.');
};

module.exports = { createTask, getTaskStatus, pollUntilComplete };
