const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array()
    });
  }
  next();
};

const validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2-50 characters'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['student', 'admin']).withMessage('Invalid role'),
  handleValidationErrors
];

const validateLogin = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

const validateQuiz = [
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 100 }).withMessage('Title max 100 chars'),
  body('duration').isInt({ min: 1, max: 180 }).withMessage('Duration must be 1-180 minutes'),
  body('category').notEmpty().withMessage('Category is required'),
  handleValidationErrors
];

const validateQuestion = [
  body('questionText').trim().notEmpty().withMessage('Question text is required'),
  body('options').isArray({ min: 4, max: 4 }).withMessage('Exactly 4 options are required'),
  body('options.*').trim().notEmpty().withMessage('All options must be non-empty'),
  body('correctAnswer').isInt({ min: 0, max: 3 }).withMessage('Correct answer index must be 0-3'),
  handleValidationErrors
];

module.exports = { validateRegister, validateLogin, validateQuiz, validateQuestion, handleValidationErrors };
