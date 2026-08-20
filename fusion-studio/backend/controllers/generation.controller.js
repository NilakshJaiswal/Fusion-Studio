const mongoose = require('mongoose');
const VideoGeneration = require('../models/VideoGeneration');
const campaignRepo = require('../repositories/campaign.repository');
const storageService = require('../services/storage.service');
const kieService = require('../services/kie.service');
const finalizeService = require('../services/finalize.service');
const { buildCallbackUrl, verifyCallback } = require('../utils/callbackToken');
const { getVideoDurationSeconds } = require('../utils/videoDuration');
const { isValidGenerationType } = require('../config/kieModels');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const CREDITS_PER_SECOND = 10;
const MIN_DURATION = 3;
const MAX_DURATION = 30;

const createGeneration = asyncHandler(async (req, res) => {
  const image = req.files.image[0];
  const video = req.files.video[0];
  const prompt = req.body.prompt || '';

  const generationType = req.body.generationType || 'motion_control';
  if (!isValidGenerationType(generationType)) {
    throw new ApiError(400, `Unsupported generation type: ${generationType}`);
  }
  const requestedResolution = generationType === 'animate_replace'
    ? (req.body.resolution === '720p' ? '720p' : '480p')
    : null;

  const durationSeconds = await getVideoDurationSeconds(video.buffer);
  if (durationSeconds < MIN_DURATION || durationSeconds > MAX_DURATION) {
    throw new ApiError(400, `Video must be between ${MIN_DURATION} and ${MAX_DURATION} seconds (yours is ${durationSeconds.toFixed(1)}s).`);
  }
  const cost = Math.ceil(durationSeconds) * CREDITS_PER_SECOND;

  if (req.user.credits < cost) throw new ApiError(402, "You don't have enough credits.");

  let generation = await campaignRepo.createInitial({
    userId: req.user._id, prompt, creditsSpent: cost, durationSeconds, generationType, requestedResolution,
  });

  try {
    const [imageUpload, videoUpload] = await Promise.all([
      storageService.uploadImage(image.buffer),
      storageService.uploadVideo(video.buffer),
    ]);

    generation = await campaignRepo.markUploaded(generation._id, {
      imageUrl: imageUpload.url, imagePublicId: imageUpload.publicId,
      videoUrl: videoUpload.url, videoPublicId: videoUpload.publicId,
    });
    if (!generation) return;

    const callBackUrl = (process.env.SERVER_URL && process.env.SERVER_URL.startsWith('https://'))
      ? buildCallbackUrl(process.env.SERVER_URL, generation._id.toString())
      : undefined;

    const taskId = await kieService.createTask({
      generationType, imageUrl: imageUpload.url, videoUrl: videoUpload.url,
      prompt, resolution: requestedResolution, callBackUrl,
    });

    generation = await campaignRepo.markTaskCreated(generation._id, taskId);
    if (!generation) return;
  } catch (err) {
    await finalizeService.finalizeFailure(generation._id, err.message);
    throw err;
  }

  res.status(202).json({ success: true, message: 'Generation started', generation });
});

const cancelGeneration = asyncHandler(async (req, res) => {
  const generation = await campaignRepo.cancel(req.params.id, req.user._id);

  if (!generation) {
    const existing = await campaignRepo.findByIdForUser(req.params.id, req.user._id);
    if (existing && ['completed', 'failed'].includes(existing.status)) {
      throw new ApiError(409, `This generation already ${existing.status} before the cancellation was processed.`);
    }
    if (existing && existing.status === 'cancelled') throw new ApiError(409, 'This generation has already been cancelled.');
    throw new ApiError(404, 'Generation not found');
  }

  console.log(`[cancel] generation ${generation._id} cancelled by user ${req.user._id}`);
  res.json({ success: true, message: 'Generation cancelled', generation });
});

const handleCallback = asyncHandler(async (req, res) => {
  const { generationId } = req.params;
  const { ts, sig } = req.query;

  if (!verifyCallback(generationId, ts, sig)) {
    console.error('[callback] signature verification failed', { generationId, ts });
    throw new ApiError(403, 'Invalid callback signature');
  }

  const generation = await VideoGeneration.findById(generationId).catch(() => null);
  if (!generation) return res.status(200).json({ success: true });
  if (generation.status === 'cancelled') return res.status(200).json({ success: true });

  const { code, data } = req.body || {};
  if (!data) return res.status(200).json({ success: true });

  const safeUrl = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : null);
  const safeProgress = (p) => {
    const n = Number(p);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
  };
  const safeMsg = (m) => (typeof m === 'string' ? m.slice(0, 500) : null);

  const progress = safeProgress(data.progress);
  const isTerminal = code === 200 || Boolean(data.failMsg);

  if (progress !== null && !isTerminal) {
    await finalizeService.updateProgress(generation._id, progress);
    return res.status(200).json({ success: true });
  }

  if (code === 200) {
    let videoUrl = safeUrl(data.video_url);
    if (!videoUrl && data.resultJson) {
      try { videoUrl = safeUrl(JSON.parse(data.resultJson).resultUrls?.[0]); } catch (_) { videoUrl = null; }
    }
    const thumbnailUrl = safeUrl(data.thumbnail_url);
    if (videoUrl) await finalizeService.finalizeSuccess(generation._id, videoUrl, { thumbnailUrl });
    else await finalizeService.finalizeFailure(generation._id, 'Callback reported success but no video URL');
  } else {
    await finalizeService.finalizeFailure(generation._id, safeMsg(data.failMsg) || 'Generation failed');
  }

  res.status(200).json({ success: true });
});

const getGenerationStatus = asyncHandler(async (req, res) => {
  const generation = await campaignRepo.findByIdForUser(req.params.id, req.user._id);
  if (!generation) throw new ApiError(404, 'Generation not found');
  res.json({ success: true, generation });
});

const getActiveGeneration = asyncHandler(async (req, res) => {
  const generation = await campaignRepo.findActiveForUser(req.user._id);
  res.json({ success: true, generation: generation || null });
});

const SORT_OPTIONS = {
  newest: { field: 'createdAt', dir: -1 }, oldest: { field: 'createdAt', dir: 1 },
  size_desc: { field: 'fileSizeBytes', dir: -1 }, size_asc: { field: 'fileSizeBytes', dir: 1 },
  duration_desc: { field: 'processingSeconds', dir: -1 }, duration_asc: { field: 'processingSeconds', dir: 1 },
};

const listGenerations = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const skip = (page - 1) * limit;
  const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';
  const { field, dir } = SORT_OPTIONS[sortKey];

  const match = { user: new mongoose.Types.ObjectId(req.user._id) };
  if (req.query.search) {
    const safe = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    match.prompt = { $regex: safe, $options: 'i' };
  }

  const sentinel = dir === -1 ? -1 : Number.MAX_SAFE_INTEGER;
  const needsCoalesce = field !== 'createdAt';
  const pipeline = [
    { $match: match },
    ...(needsCoalesce ? [{ $addFields: { _sortValue: { $ifNull: [`$${field}`, sentinel] } } }] : []),
    { $sort: { [needsCoalesce ? '_sortValue' : field]: dir, _id: -1 } },
    { $facet: { data: [{ $skip: skip }, { $limit: limit }], totalCount: [{ $count: 'count' }] } },
  ];

  const [result] = await VideoGeneration.aggregate(pipeline);
  const items = result.data;
  const total = result.totalCount[0]?.count || 0;
  res.json({ success: true, generations: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

const getGeneration = asyncHandler(async (req, res) => {
  const generation = await campaignRepo.findByIdForUser(req.params.id, req.user._id);
  if (!generation) throw new ApiError(404, 'Generation not found');
  res.json({ success: true, generation });
});

const deleteGeneration = asyncHandler(async (req, res) => {
  const generation = await campaignRepo.findByIdForUser(req.params.id, req.user._id);
  if (!generation) throw new ApiError(404, 'Generation not found');

  await Promise.all([
    storageService.deleteAsset(generation.sourceImagePublicId, 'image'),
    storageService.deleteAsset(generation.sourceVideoPublicId, 'video'),
    storageService.deleteAsset(generation.resultVideoPublicId, 'video'),
  ]);
  await campaignRepo.deleteForUser(req.params.id, req.user._id);
  res.json({ success: true, message: 'Generation deleted' });
});

module.exports = {
  createGeneration, cancelGeneration, handleCallback, getGenerationStatus, getActiveGeneration,
  listGenerations, getGeneration, deleteGeneration,
};
