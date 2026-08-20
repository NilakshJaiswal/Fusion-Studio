const ffmpeg = require('fluent-ffmpeg');
const ffprobeStatic = require('ffprobe-static');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const ApiError = require('./ApiError');

ffmpeg.setFfprobePath(ffprobeStatic.path);

const getVideoDurationSeconds = async (buffer) => {
  const tmpPath = path.join(os.tmpdir(), `probe-${crypto.randomBytes(8).toString('hex')}.mp4`);
  await fs.writeFile(tmpPath, buffer);

  try {
    const duration = await new Promise((resolve, reject) => {
      ffmpeg.ffprobe(tmpPath, (err, metadata) => {
        if (err) return reject(err);
        const d = metadata?.format?.duration;
        if (!d) return reject(new Error('duration not found in metadata'));
        resolve(d);
      });
    });
    return duration;
  } catch (err) {
    throw new ApiError(400, `Could not read video duration: ${err.message}`);
  } finally {
    fs.unlink(tmpPath).catch(() => {});
  }
};

module.exports = { getVideoDurationSeconds };
