const mongoose = require('mongoose');

const videoGenerationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    taskId: { type: String, index: true, default: null },
    model: { type: String, default: 'kling-2.6/motion-control' },
    generationType: { type: String, enum: ['motion_control', 'animate_replace'], default: 'motion_control', index: true },
    requestedResolution: { type: String, default: null },
    prompt: { type: String, trim: true, maxlength: [2000, 'Prompt cannot exceed 2000 characters'], default: '' },
    durationSeconds: { type: Number, default: null },
    sourceImageUrl: { type: String, required: true },
    sourceVideoUrl: { type: String, required: true },
    sourceImagePublicId: { type: String, default: null },
    sourceVideoPublicId: { type: String, default: null },
    resultVideoUrl: { type: String, default: null },
    resultVideoPublicId: { type: String, default: null },
    thumbnailUrl: { type: String, default: null },
    fileSizeBytes: { type: Number, default: null },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    processingSeconds: { type: Number, default: null },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    retryCount: { type: Number, default: 0 },
    lastCheckedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['pending', 'uploading', 'queued', 'processing', 'completed', 'failed', 'cancelled'],
      default: 'pending', index: true,
    },
    error: { type: String, default: null },
    creditsSpent: { type: Number, default: 200 },
    creditsDeducted: { type: Boolean, default: false },
    isFinalized: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: null },
    failedAt: { type: Date, default: null },
    pollLockedBy: { type: String, default: null },
    pollLockedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

videoGenerationSchema.virtual('resolution').get(function () {
  return this.width && this.height ? `${this.width}x${this.height}` : null;
});
videoGenerationSchema.set('toJSON', { virtuals: true });

videoGenerationSchema.index({ user: 1, createdAt: -1 });
videoGenerationSchema.index({ user: 1, status: 1 });
videoGenerationSchema.index({ isFinalized: 1, status: 1 });

module.exports = mongoose.model('VideoGeneration', videoGenerationSchema);
