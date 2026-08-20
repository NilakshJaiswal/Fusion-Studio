const express = require('express');
const {
  createGeneration, cancelGeneration, handleCallback, getGenerationStatus, getActiveGeneration,
  listGenerations, getGeneration, deleteGeneration,
} = require('../controllers/generation.controller');
const { requireAuth } = require('../middleware/auth');
const { uploadGenerationFiles, validateGenerationUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const { createGenerationRules } = require('../validators/generation.validators');

const router = express.Router();

router.post('/callback/:generationId', handleCallback);

router.use(requireAuth);

router.post('/', uploadGenerationFiles, validateGenerationUpload, createGenerationRules, validate, createGeneration);
router.get('/active', getActiveGeneration);
router.get('/', listGenerations);
router.get('/:id/status', getGenerationStatus);
router.post('/:id/cancel', cancelGeneration);
router.get('/:id', getGeneration);
router.delete('/:id', deleteGeneration);

module.exports = router;
