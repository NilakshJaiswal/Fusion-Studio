const VideoGeneration = require('../models/VideoGeneration');
const storageService = require('./storage.service');
const { deductForGeneration } = require('./credit.service');

const withRetry = async (fn, { attempts = 5, baseDelay = 1500 } = {}) => {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, baseDelay * 2 ** i));
    }
  }
  throw lastErr;
};

const updateProgress = async (generationId, progress) => {
  await VideoGeneration.updateOne({ _id: generationId, isFinalized: false }, { $set: { progress } });
};

const computeProcessingSeconds = (generation, completedAt) =>
  Math.max(0, (completedAt.getTime() - generation.createdAt.getTime()) / 1000);

const finalizeSuccess = async (generationId, kieVideoUrl, opts = {}) => {
  const claimed = await VideoGeneration.findOneAndUpdate(
    { _id: generationId, isFinalized: false },
    { $set: { status: 'processing', isFinalized: true, progress: 100 } },
    { new: true }
  );
  if (!claimed) return null;

  let hosted;
  try {
    hosted = await withRetry(() => storageService.uploadFromUrl(kieVideoUrl));
  } catch (err) {
    console.error(`[finalize] permanent storage failed for ${generationId} after retries:`, err.message);
    await VideoGeneration.updateOne(
      { _id: generationId },
      { $set: { status: 'failed', error: `Could not save video to permanent storage: ${err.message}`, completedAt: new Date(), failedAt: new Date() } }
    );
    return null;
  }

  const completedAt = new Date();
  claimed.resultVideoUrl = hosted.url;
  claimed.resultVideoPublicId = hosted.publicId;
  claimed.fileSizeBytes = hosted.bytes;
  claimed.width = hosted.width;
  claimed.height = hosted.height;
  if (opts.thumbnailUrl) claimed.thumbnailUrl = opts.thumbnailUrl;
  claimed.status = 'completed';
  claimed.completedAt = completedAt;
  claimed.processingSeconds = computeProcessingSeconds(claimed, completedAt);
  await claimed.save();

  try {
    await deductForGeneration({
      userId: claimed.user,
      amount: claimed.creditsSpent,
      generationId: claimed._id,
      description: `Video generation completed (${claimed.durationSeconds ? claimed.durationSeconds.toFixed(1) + 's' : ''})`,
    });
    claimed.creditsDeducted = true;
    await claimed.save();
  } catch (err) {
    console.error(`[finalize] CREDIT DEDUCTION FAILED for generation ${claimed._id}:`, err.message);
  }

  return claimed;
};

const finalizeFailure = async (generationId, failMsg) => {
  const claimed = await VideoGeneration.findOneAndUpdate(
    { _id: generationId, isFinalized: false },
    {
      $set: {
        status: 'failed',
        error: failMsg || 'Generation failed',
        isFinalized: true,
        completedAt: new Date(),
        failedAt: new Date(),
      },
    },
    { new: true }
  );
  return claimed;
};

module.exports = { finalizeSuccess, finalizeFailure, updateProgress };
