const { body, param } = require('express-validator');

/**
 * Validation rules for user login
 */
const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
];

/**
 * Validation rules for user registration
 */
const registerValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s.]+$/).withMessage('Name can only contain letters, spaces, and periods'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail()
    .custom((value, { req }) => {
      const role = req.body.role;
      if (role === 'teacher' && !value.toLowerCase().includes('siet.ac.in')) {
        throw new Error('Teacher email must contain siet.ac.in domain');
      }
      if (role === 'student' && !value.toLowerCase().includes('srishakthi.ac.in')) {
        throw new Error('Student email must contain srishakthi.ac.in domain');
      }
      return true;
    }),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6, max: 50 }).withMessage('Password must be between 6 and 50 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),

  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['student', 'teacher', 'admin']).withMessage('Role must be either student, teacher, or admin'),

  body('phone')
    .optional()
    .trim()
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Please provide a valid Indian phone number'),

  body('rollNumber')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Roll number is required for students')
    .matches(/^[A-Z0-9]+$/).withMessage('Roll number must contain only uppercase letters and numbers'),

  body('department')
    .if(body('role').isIn(['student', 'teacher']))
    .notEmpty().withMessage('Department is required'),

  body('year')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Year is required for students')
    .isIn(['First Year', 'Second Year', 'Third Year', 'Fourth Year'])
    .withMessage('Year must be First Year, Second Year, Third Year, or Fourth Year'),

  body('section')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Section is required for students')
    .matches(/^[A-Z]$/).withMessage('Section must be a single uppercase letter'),

  body('employeeId')
    .if(body('role').equals('teacher'))
    .notEmpty().withMessage('Employee ID is required for teachers')
    .matches(/^[A-Z0-9]+$/).withMessage('Employee ID must contain only uppercase letters and numbers'),

  body('qualification')
    .if(body('role').equals('teacher'))
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Qualification must not exceed 200 characters'),

  body('experience')
    .if(body('role').equals('teacher'))
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Experience must be between 0 and 50 years'),
];

/**
 * Validation rules for password change
 */
const changePasswordValidation = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6, max: 50 }).withMessage('New password must be between 6 and 50 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),

  body('confirmPassword')
    .notEmpty().withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

/**
 * Validation rules for password reset request
 */
const forgotPasswordValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

/**
 * Validation rules for password reset
 */
const resetPasswordValidation = [
  param('token')
    .notEmpty().withMessage('Reset token is required')
    .isLength({ min: 32, max: 128 }).withMessage('Invalid reset token'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6, max: 50 }).withMessage('New password must be between 6 and 50 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),

  body('confirmPassword')
    .notEmpty().withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

/**
 * Validation rules for profile update
 */
const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s.]+$/).withMessage('Name can only contain letters, spaces, and periods'),

  body('phone')
    .optional()
    .trim()
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Please provide a valid Indian phone number'),

  body('biometricData')
    .optional()
    .isString().withMessage('Biometric data must be a string'),

  body('faceData')
    .optional()
    .isString().withMessage('Face data must be a string'),
];

/**
 * Validation rules for biometric verification
 */
const biometricVerificationValidation = [
  // Either biometricData or faceData is required; both can be present.
  body('biometricData')
    .optional()
    .isString().withMessage('Biometric data must be a string')
    .notEmpty().withMessage('Biometric data cannot be empty'),

  body('faceData')
    .optional()
    .isString().withMessage('Face data must be a string')
    .notEmpty().withMessage('Face data cannot be empty'),

  body().custom((value) => {
    if (!value.biometricData && !value.faceData) {
      throw new Error('Either biometric data or face data is required');
    }
    return true;
  }),
];

/**
 * Validation rules for email verification
 */
const verifyEmailValidation = [
  param('token')
    .notEmpty().withMessage('Verification token is required')
    .isLength({ min: 32, max: 128 }).withMessage('Invalid verification token'),
];

/**
 * Validation rules for refresh token
 */
const refreshTokenValidation = [
  body('refreshToken')
    .notEmpty().withMessage('Refresh token is required')
    .isJWT().withMessage('Invalid refresh token format'),
];

/**
 * Validation rules for logout
 */
const logoutValidation = [
  body('refreshToken')
    .optional()
    .isJWT().withMessage('Invalid refresh token format'),
];

/**
 * Validation rules for OTP verification
 */
const verifyOTPValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address'),

  body('otp')
    .notEmpty().withMessage('OTP is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
    .isNumeric().withMessage('OTP must contain only numbers'),
];

/**
 * Validation rules for sending OTP
 */
const sendOTPValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('purpose')
    .optional()
    .isIn(['registration', 'password_reset', 'verification'])
    .withMessage('Invalid OTP purpose'),
];

/**
 * Validation rules for two-factor authentication
 */
const twoFactorValidation = [
  body('code')
    .notEmpty().withMessage('2FA code is required')
    .isLength({ min: 6, max: 6 }).withMessage('2FA code must be 6 digits')
    .isNumeric().withMessage('2FA code must contain only numbers'),
];

/**
 * Middleware to sanitize user input
 */
const sanitizeInput = (req, res, next) => {
  // Remove any HTML tags from string inputs
  const sanitize = (obj) => {
    for (let key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = obj[key].trim().replace(/<[^>]*>/g, '');
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitize(obj[key]);
      }
    }
  };
  if (req.body) sanitize(req.body);
  if (req.query) sanitize(req.query);
  if (req.params) sanitize(req.params);
  next();
};

module.exports = {
  loginValidation,
  registerValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  updateProfileValidation,
  biometricVerificationValidation,
  verifyEmailValidation,
  refreshTokenValidation,
  logoutValidation,
  verifyOTPValidation,
  sendOTPValidation,
  twoFactorValidation,
  sanitizeInput,
};