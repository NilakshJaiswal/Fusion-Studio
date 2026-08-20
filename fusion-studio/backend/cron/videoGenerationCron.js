const cron = require('node-cron');
const crypto = require('crypto');
const campaignRepo = require('../repositories/campaign.repository');
const kieService = require('../services/kie.service');
const finalizeService = require('../services/finalize.service');

const CRON_INSTANCE_ID = `cron-${crypto.randomUUID()}`;

const INTERVAL_SECONDS = Number(process.env.CRON_INTERVAL_SECONDS) || 30;
const MAX_RETRIES = Number(process.env.CRON_MAX_RETRIES) || 20;
const MIN_SECONDS_BETWEEN_CHECKS = Math.max(5, Math.floor(INTERVAL_SECONDS / 2));
const LOCK_STALE_MS = INTERVAL_SECONDS * 1000 * 2;

let task = null;
let running = false;

const checkOne = async (generation) => {
  const { _id, taskId, retryCount } = generation;
  console.log(`[CRON] Checking task: ${taskId} (generation ${_id}, attempt ${retryCount + 1}/${MAX_RETRIES})`);

  let result;
  try {
    result = await kieService.getTaskStatus(taskId);
  } catch (err) {
    console.error(`[CRON] Error checking task ${taskId}:`, err.message);
    await campaignRepo.recordCheck(_id);
    await campaignRepo.releaseLock(_id, CRON_INSTANCE_ID);

    const updated = retryCount + 1;
    if (updated >= MAX_RETRIES) {
      console.warn(`[CRON] Task ${taskId} exceeded max retries (${MAX_RETRIES}) after repeated check failures — marking failed.`);
      await finalizeService.finalizeFailure(_id, `Exceeded maximum status-check attempts (${MAX_RETRIES}): ${err.message}`);
    }
    return;
  }

  const { state, resultUrls, failMsg } = result;

  if (state === 'success') {
    const videoUrl = resultUrls?.[0];
    if (videoUrl) {
      await finalizeService.finalizeSuccess(_id, videoUrl);
      console.log(`[CRON] Task ${taskId} completed. Database updated.`);
    } else {
      await finalizeService.finalizeFailure(_id, 'Generation completed but returned no video URL');
      console.warn(`[CRON] Task ${taskId} reported success but had no video URL — marked failed.`);
    }
    await campaignRepo.releaseLock(_id, CRON_INSTANCE_ID);
    return;
  }

  if (state === 'fail') {
    await finalizeService.finalizeFailure(_id, failMsg || 'Generation failed');
    await campaignRepo.releaseLock(_id, CRON_INSTANCE_ID);
    console.log(`[CRON] Task ${taskId} failed: ${failMsg || 'no message provided'}`);
    return;
  }

  await campaignRepo.recordCheck(_id);
  await campaignRepo.releaseLock(_id, CRON_INSTANCE_ID);

  const updatedRetryCount = retryCount + 1;
  console.log(`[CRON] Task ${taskId} still ${state || 'processing'}. Retry count: ${updatedRetryCount}/${MAX_RETRIES}`);

  if (updatedRetryCount >= MAX_RETRIES) {
    console.warn(`[CRON] Task ${taskId} exceeded max retries (${MAX_RETRIES}) while still processing — marking failed to stop endless retries.`);
    await finalizeService.finalizeFailure(_id, `Generation did not complete after ${MAX_RETRIES} status checks (possible timeout).`);
  }
};

const runSweep = async () => {
  if (running) {
    console.log('[CRON] Previous sweep still running — skipping this tick to avoid overlap.');
    return;
  }
  running = true;

  try {
    console.log('[CRON] Running generation checker...');
    const pending = await campaignRepo.findPendingForCronCheck(MAX_RETRIES, MIN_SECONDS_BETWEEN_CHECKS);
    console.log(`[CRON] Found ${pending.length} pending job(s).`);

    for (const generation of pending) {
      try {
        const claimed = await campaignRepo.claimForPolling(generation._id, CRON_INSTANCE_ID, LOCK_STALE_MS);
        if (!claimed) {
          console.log(`[CRON] Task ${generation.taskId} is locked by another instance — skipping.`);
          continue;
        }
        await checkOne(claimed);
      } catch (err) {
        console.error(`[CRON] Unexpected error processing generation ${generation._id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[CRON] Sweep failed unexpectedly:', err.message);
  } finally {
    running = false;
  }
};

const cleanupUnrecoverableUploads = async () => {
  const stuck = await campaignRepo.findUnrecoverableUploads();
  for (const gen of stuck) {
    await campaignRepo.markUnrecoverable(gen._id);
    console.warn(`[CRON] Marked unrecoverable mid-upload job as failed: ${gen._id}`);
  }
  if (stuck.length) console.log(`[CRON] Cleaned up ${stuck.length} unrecoverable upload(s) from a previous server run.`);
};

const start = () => {
  if (task) {
    console.log('[CRON] Video generation cron already running — skipping duplicate start.');
    return;
  }

  cleanupUnrecoverableUploads().catch((err) => console.error('[CRON] Boot cleanup failed:', err.message));

  const cronExpression = `*/${INTERVAL_SECONDS} * * * * *`;
  task = cron.schedule(cronExpression, runSweep);
  console.log(`[CRON] Video generation cron started (every ${INTERVAL_SECONDS}s, max ${MAX_RETRIES} retries, instance ${CRON_INSTANCE_ID}).`);
};

const stop = () => {
  if (task) {
    task.stop();
    task = null;
    console.log('[CRON] Video generation cron stopped.');
  }
};

module.exports = { start, stop, runSweep, CRON_INSTANCE_ID };
