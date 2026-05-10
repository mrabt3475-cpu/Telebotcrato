const { body, validationResult } = require('express-validator');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// Validation rules for bot creation
const validateBotCreation = [
  body('botName')
    .trim()
    .notEmpty().withMessage('Bot name is required')
    .isLength({ min: 3, max: 50 }).withMessage('Bot name must be between 3 and 50 characters'),
  body('description')
    .trim()
    .optional()
    .isLength({ max: 500 }).withMessage('Description must not exceed 500 characters'),
  body('aiModel')
    .optional()
    .isIn(['gpt-4', 'gpt-3.5-turbo', 'claude-3', 'custom']).withMessage('Invalid AI model'),
  body('capabilities')
    .optional()
    .isArray().withMessage('Capabilities must be an array'),
];

// Validation rules for user registration
const validateUserRegistration = [
  body('telegramId')
    .notEmpty().withMessage('Telegram ID is required')
    .isNumeric().withMessage('Telegram ID must be numeric'),
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required'),
  body('username')
    .trim()
    .optional()
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Invalid username format'),
];

// Validation rules for credit purchase
const validateCreditPurchase = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isInt({ min: 1, max: 100000 }).withMessage('Amount must be between 1 and 100000'),
  body('paymentMethod')
    .notEmpty().withMessage('Payment method is required')
    .isIn(['stripe', 'paypal', 'wallet']).withMessage('Invalid payment method'),
];

module.exports = {
  handleValidationErrors,
  validateBotCreation,
  validateUserRegistration,
  validateCreditPurchase
};