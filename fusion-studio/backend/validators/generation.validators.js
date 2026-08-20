const { body } = require('express-validator');

const createGenerationRules = [
  body('prompt').optional({ nullable: true }).trim().isLength({ max: 2000 }).withMessage('Prompt cannot exceed 2000 characters'),
];

module.exports = { createGenerationRules };
