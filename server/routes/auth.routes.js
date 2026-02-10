const express = require('express');
const router = express.Router();

// Import controllers
const {
  register,
  login,
  getProfile,
  changePassword,
  verifyBiometric,
  logout
} = require('../controllers/auth.controller');

const { protect } = require('../middleware/auth.middleware');
const { 
  loginValidation, 
  registerValidation, 
  changePasswordValidation, 
  biometricVerificationValidation 
} = require('../validators/auth.validator');
const { validate } = require('../middleware/validation.middleware');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (admin only in production)
 * @access  Public (should be protected in production)
 */
router.post('/register', registerValidation, validate, register);

/**
 * @route   POST /api/auth/login
 * @desc    Login user with email and password
 * @access  Public
 */
router.post('/login', loginValidation, validate, login);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Private
 */
router.post('/logout', protect, logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private
 */
router.get('/me', protect, getProfile);

/**
 * @route   PUT /api/auth/password
 * @desc    Update user password
 * @access  Private
 */
router.put('/password', protect, changePasswordValidation, validate, changePassword);

/**
 * @route   POST /api/auth/biometric
 * @desc    Submit biometric data (face/fingerprint)
 * @access  Private
 */
router.post('/biometric', protect, biometricVerificationValidation, validate, verifyBiometric);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset email
 * @access  Public
 */
// router.post('/forgot-password', forgotPassword);

/**
 * @route   POST /api/auth/reset-password/:token
 * @desc    Reset password with token
 * @access  Public
 */
// router.post('/reset-password/:token', resetPassword);

/**
 * @route   GET /api/auth/verify-email/:token
 * @desc    Verify email address
 * @access  Public
 */
// router.get('/verify-email/:token', verifyEmail);

module.exports = router;
