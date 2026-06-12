/**
 * Input Validation Middleware
 * Validates and sanitizes all incoming request data
 */

const { body, param, query, validationResult } = require('express-validator');

/**
 * Central validation result handler
 */
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

// ─── Auth Validators ──────────────────────────────────────────────────────────

const registerValidator = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 80 }).withMessage('Full name must be 2–80 characters'),
  body('email')
    .trim()
    .isEmail().withMessage('Valid email address required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  handleValidation
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation
];

// ─── Analysis Validators ──────────────────────────────────────────────────────

const analysisValidator = [
  body('question')
    .trim()
    .notEmpty().withMessage('Question is required')
    .isLength({ min: 5, max: 2000 }).withMessage('Question must be 5–2000 characters'),
  handleValidation
];

// ─── History Validators ───────────────────────────────────────────────────────

const historyQueryValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1–50'),
  query('startDate').optional().isISO8601().withMessage('Invalid start date'),
  query('endDate').optional().isISO8601().withMessage('Invalid end date'),
  handleValidation
];

module.exports = {
  registerValidator,
  loginValidator,
  analysisValidator,
  historyQueryValidator
};
