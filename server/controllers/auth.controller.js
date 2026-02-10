/**
 * Auth Controller
 * Handles authentication, user registration/profile, and biometric verification.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwt: jwtConfig } = require('../config/env');

/**
 * Generate JWT Token
 * @param {string} userId
 * @param {string} role
 * @returns {string} JWT Token
 */
function generateToken(userId, role) {
  return jwt.sign(
    { userId, role },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expire }
  );
}

/**
 * @route POST /api/auth/login
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact admin.'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password.trim(), user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate token
    const token = generateToken(user._id, user.role);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message
    });
  }
}

/**
 * @route POST /api/auth/register
 * (Admin creates users)
 */
async function register(req, res) {
  try {
    const {
      name,
      email,
      password,
      role,
      rollNumber,
      department,
      year,
      section,
      employeeId,
      phone
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Validate email domain based on role
    if (role === 'teacher' && !email.includes('siet.ac.in')) {
      return res.status(400).json({
        success: false,
        message: 'Teacher email must contain siet.ac.in domain'
      });
    }

    if (role === 'student' && !email.includes('srishakthi.ac.in')) {
      return res.status(400).json({
        success: false,
        message: 'Student email must contain srishakthi.ac.in domain'
      });
    }

    // Create user object
    const userData = {
      name,
      email,
      password,
      role,
      phone
    };

    // Add role-specific fields
    if (role === 'student') {
      userData.rollNumber = rollNumber;
      userData.department = department;
      userData.year = year;
      userData.section = section;
    } else if (role === 'teacher') {
      userData.employeeId = employeeId;
      userData.department = department;
    }

    // Create new user
    const user = await User.create(userData);

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: userResponse
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration',
      error: error.message
    });
  }
}

/**
 * @route GET /api/auth/profile
 */
async function getProfile(req, res) {
  try {
    const user = await User.findById(req.user.userId).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching profile',
      error: error.message
    });
  }
}

/**
 * @route PUT /api/auth/profile
 */
async function updateProfile(req, res) {
  try {
    const { name, phone, biometricData, faceData } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (biometricData) updateData.biometricData = biometricData;
    if (faceData) updateData.faceData = faceData;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating profile',
      error: error.message
    });
  }
}

/**
 * @route POST /api/auth/change-password
 */
async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    // Find user with password
    const user = await User.findById(req.user.userId).select('+password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error changing password',
      error: error.message
    });
  }
}

/**
 * @route POST /api/auth/logout
 */
async function logout(req, res) {
  try {
    // JWT logout is client handled; optionally implement token blacklist here
    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during logout',
      error: error.message
    });
  }
}

/**
 * @route POST /api/auth/verify-biometric
 */
async function verifyBiometric(req, res) {
  try {
    const { biometricData, faceData } = req.body;

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    let isVerified = false;

    // Simple verification logic (for production, use proper biometric verification)
    if (biometricData && user.biometricData) {
      isVerified = biometricData === user.biometricData;
    } else if (faceData && user.faceData) {
      isVerified = faceData === user.faceData;
    }

    res.status(200).json({
      success: true,
      verified: isVerified,
      message: isVerified ? 'Verification successful' : 'Verification failed'
    });

  } catch (error) {
    console.error('Biometric verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during verification',
      error: error.message
    });
  }
}

// Route-to-controller mapping for use in routes/auth.routes.js.
module.exports = {
  login,
  register,
  getProfile,
  updateProfile,
  changePassword,
  logout,
  verifyBiometric
};