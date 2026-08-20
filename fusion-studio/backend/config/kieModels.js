const KIE_MODELS = {
  motion_control: {
    kieModel: 'kling-2.6/motion-control',
    buildInput: ({ imageUrl, videoUrl, prompt }) => ({
      prompt,
      input_urls: [imageUrl],
      video_urls: [videoUrl],
      mode: '720p',
      character_orientation: 'image',
      background_source: 'input_video',
    }),
  },
  animate_replace: {
    kieModel: 'wan/2-2-animate-replace',
    buildInput: ({ imageUrl, videoUrl, resolution }) => ({
      video_url: videoUrl,
      image_url: imageUrl,
      resolution: resolution === '720p' ? '720p' : '480p',
    }),
  },
};

const isValidGenerationType = (type) => Object.prototype.hasOwnProperty.call(KIE_MODELS, type);

module.exports = { KIE_MODELS, isValidGenerationType };
