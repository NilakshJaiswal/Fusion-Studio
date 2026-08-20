const VideoGeneration = require('../models/VideoGeneration');

const ACTIVE_STATUSES = ['pending', 'uploading', 'queued', 'processing'];

const createInitial = ({ userId, prompt, creditsSpent, durationSeconds, generationType, requestedResolution }) =>
  VideoGeneration.create({
    user: userId, prompt, creditsSpent, durationSeconds,
    generationType: generationType || 'motion_control',
    requestedResolution: requestedResolution || null,
    status: 'uploading', sourceImageUrl: 'pending', sourceVideoUrl: 'pending',
  });

const markUploaded = (id, { imageUrl, imagePublicId, videoUrl, videoPublicId }) =>
  VideoGeneration.findByIdAndUpdate(
    id,
    { $set: { sourceImageUrl: imageUrl, sourceImagePublicId: imagePublicId, sourceVideoUrl: videoUrl, sourceVideoPublicId: videoPublicId, status: 'queued' } },
    { new: true }
  );

const markTaskCreated = (id, taskId) =>
  VideoGeneration.findOneAndUpdate(
    { _id: id, status: { $ne: 'cancelled' } },
    { $set: { taskId, status: 'processing' } },
    { new: true }
  );

const findByIdForUser = (id, userId) => VideoGeneration.findOne({ _id: id, user: userId });

const findActiveForUser = (userId) =>
  VideoGeneration.findOne({ user: userId, status: { $in: ACTIVE_STATUSES } }).sort({ createdAt: -1 });

const cancel = (id, userId) =>
  VideoGeneration.findOneAndUpdate(
    { _id: id, user: userId, status: { $in: ACTIVE_STATUSES }, isFinalized: false },
    { $set: { status: 'cancelled', isFinalized: true, cancelledAt: new Date(), cancellationReason: 'User Cancelled' } },
    { new: true }
  );

const deleteForUser = (id, userId) => VideoGeneration.findOneAndDelete({ _id: id, user: userId });

const claimForPolling = async (generationId, instanceId, staleMs) => {
  const staleCutoff = new Date(Date.now() - staleMs);
  return VideoGeneration.findOneAndUpdate(
    {
      _id: generationId,
      isFinalized: false,
      $or: [{ pollLockedBy: null }, { pollLockedAt: { $lt: staleCutoff } }],
    },
    { $set: { pollLockedBy: instanceId, pollLockedAt: new Date() } },
    { new: true }
  );
};

const releaseLock = (generationId, instanceId) =>
  VideoGeneration.updateOne(
    { _id: generationId, pollLockedBy: instanceId },
    { $set: { pollLockedBy: null, pollLockedAt: null } }
  );

const recordCheck = (generationId, { incrementRetry = true } = {}) =>
  VideoGeneration.updateOne(
    { _id: generationId },
    { $set: { lastCheckedAt: new Date() }, ...(incrementRetry ? { $inc: { retryCount: 1 } } : {}) }
  );

const findPendingForCronCheck = (maxRetries, minSecondsSinceLastCheck) => {
  const cutoff = new Date(Date.now() - minSecondsSinceLastCheck * 1000);
  return VideoGeneration.find({
    isFinalized: false,
    status: { $in: ['queued', 'processing'] },
    taskId: { $ne: null },
    retryCount: { $lt: maxRetries },
    $or: [{ lastCheckedAt: null }, { lastCheckedAt: { $lt: cutoff } }],
  });
};

const findUnrecoverableUploads = () =>
  VideoGeneration.find({ isFinalized: false, status: { $in: ['pending', 'uploading'] }, taskId: null });

const markUnrecoverable = (id) =>
  VideoGeneration.updateOne(
    { _id: id, isFinalized: false },
    { $set: { status: 'failed', isFinalized: true, error: 'Generation was interrupted by a server restart before it could start. Please try again.', completedAt: new Date(), failedAt: new Date() } }
  );

module.exports = {
  createInitial, markUploaded, markTaskCreated, findByIdForUser, findActiveForUser,
  cancel, deleteForUser, claimForPolling, releaseLock, recordCheck,
  findPendingForCronCheck, findUnrecoverableUploads, markUnrecoverable,
  ACTIVE_STATUSES,
};
