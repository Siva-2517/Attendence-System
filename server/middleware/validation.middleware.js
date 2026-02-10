// server/middleware/validation.middleware.js

const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

/**
 * Handle validation results from express-validator.
 */
function validate(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path || error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }

  next();
}

/**
 * Validate MongoDB ObjectId for params, body, or query.
 */
function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const id = req.params[paramName] || req.body[paramName] || req.query[paramName];

    if (!id) {
      return res.status(400).json({
        success: false,
        message: `${paramName} is required`
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${paramName} format`
      });
    }

    next();
  };
}

/**
 * Validate required email and its format.
 */
function validateEmail(req, res, next) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email is required'
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid email format'
    });
  }

  next();
}

/**
 * Ensure email domain matches role.
 */
function validateEmailDomain(req, res, next) {
  const { email, role } = req.body;

  if (!email || !role) {
    return res.status(400).json({
      success: false,
      message: 'Email and role are required'
    });
  }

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

  next();
}

/**
 * Validate password min length.
 */
function validatePassword(req, res, next) {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({
      success: false,
      message: 'Password is required'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long'
    });
  }

  next();
}

/**
 * Validate that startDate/endDate are valid & correct order.
 */
function validateDateRange(req, res, next) {
  // Accept from either body or query
  const { startDate, endDate } = req.query.startDate || req.query.endDate ? req.query : req.body;

  if (!startDate || !endDate) {
    return res.status(400).json({
      success: false,
      message: 'Start date and end date are required'
    });
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid date format'
    });
  }

  if (start > end) {
    return res.status(400).json({
      success: false,
      message: 'Start date must be before end date'
    });
  }

  next();
}

/**
 * Validate roll number format
 */
function validateRollNumber(req, res, next) {
  const { rollNumber } = req.body;

  if (!rollNumber) {
    return res.status(400).json({
      success: false,
      message: 'Roll number is required'
    });
  }

  const rollNumberRegex = /^[A-Z0-9]+$/i;

  if (!rollNumberRegex.test(rollNumber)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid roll number format'
    });
  }

  next();
}

/**
 * Validate phone number (if present)
 */
function validatePhone(req, res, next) {
  const { phone } = req.body;

  if (phone) {
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be 10 digits'
      });
    }
  }

  next();
}

/**
 * Validate attendance creation/update data.
 */
function validateAttendanceData(req, res, next) {
  const { studentId, subjectId, date, isPresent } = req.body;
  const errors = [];

  if (!studentId) errors.push('Student ID is required');
  if (!subjectId) errors.push('Subject ID is required');
  if (typeof isPresent !== 'boolean') errors.push('isPresent must be a boolean');

  if (date) {
    const attendanceDate = new Date(date);
    if (isNaN(attendanceDate.getTime())) {
      errors.push('Invalid date format');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

/**
 * Validate QR generation endpoint body input.
 */
function validateQRGeneration(req, res, next) {
  const { subjectId, className, rollNumberStart, rollNumberEnd } = req.body;
  const errors = [];

  if (!subjectId) errors.push('Subject ID is required');
  if (!className) errors.push('Class name is required');

  if (rollNumberStart && rollNumberEnd) {
    const start = parseInt(rollNumberStart, 10);
    const end = parseInt(rollNumberEnd, 10);

    if (isNaN(start) || isNaN(end)) {
      errors.push('Roll number range must be numbers');
    } else if (start > end) {
      errors.push('Start roll number must be less than end roll number');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

/**
 * Validate online session creation input.
 */
function validateOnlineSession(req, res, next) {
  const { subjectId, duration, pollQuestions } = req.body;
  const errors = [];

  if (!subjectId) errors.push('Subject ID is required');
  if (!duration || duration <= 0) errors.push('Valid duration is required');

  if (pollQuestions && Array.isArray(pollQuestions)) {
    if (pollQuestions.length < 5) {
      errors.push('At least 5 poll questions are required');
    }

    pollQuestions.forEach((question, index) => {
      if (!question.question) {
        errors.push(`Question ${index + 1}: Question text is required`);
      }
      if (!question.options || !Array.isArray(question.options) || question.options.length < 2) {
        errors.push(`Question ${index + 1}: At least 2 options are required`);
      }
      if (!question.correctAnswer) {
        errors.push(`Question ${index + 1}: Correct answer is required`);
      }
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

/**
 * Validate OD (On Duty) request input.
 */
function validateODRequest(req, res, next) {
  const { subjectId, date, reason } = req.body;
  const errors = [];

  if (!subjectId) errors.push('Subject ID is required');
  if (!date) errors.push('Date is required');
  if (!reason || reason.trim().length === 0) errors.push('Reason is required');

  if (date) {
    const odDate = new Date(date);
    if (isNaN(odDate.getTime())) {
      errors.push('Invalid date format');
    } else {
      // Only check for past dates if the date is valid
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (odDate < today) {
        errors.push('Cannot request OD for past dates');
      }
    }
  }

  if (reason && reason.length < 10) {
    errors.push('Reason must be at least 10 characters');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

/**
 * Validate subject creation/update input data.
 */
function validateSubjectData(req, res, next) {
  const { name, code, credits, department, year } = req.body;
  const errors = [];

  if (!name || name.trim().length === 0) errors.push('Subject name is required');
  if (!code || code.trim().length === 0) errors.push('Subject code is required');
  if (!credits || credits <= 0) errors.push('Valid credits value is required');
  if (!department) errors.push('Department is required');

  if (year) {
    const yearNum = parseInt(year, 10);
    if (isNaN(yearNum) || yearNum < 1 || yearNum > 4) {
      errors.push('Year must be between 1 and 4');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
}

/**
 * Validate file upload for existence, size, and (optionally) mimetype.
 */
function validateFileUpload(allowedTypes = []) {
  return (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (req.file.size > maxSize) {
      return res.status(400).json({
        success: false,
        message: 'File size exceeds 5MB limit'
      });
    }

    if (allowedTypes.length > 0 && !allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`
      });
    }

    next();
  };
}

/**
 * Validate/normalize pagination on req.query (page & limit).
 */
function validatePagination(req, res, next) {
  let { page, limit } = req.query;

  page = parseInt(page, 10) || 1;
  limit = parseInt(limit, 10) || 10;

  if (page < 1) page = 1;
  if (limit < 1) limit = 10;
  if (limit > 100) limit = 100;

  req.query.page = page;
  req.query.limit = limit;

  next();
}

/**
 * Validate biometric/face data present in request body.
 */
function validateBiometricData(req, res, next) {
  const { biometricData, faceData } = req.body;

  if (!biometricData && !faceData) {
    return res.status(400).json({
      success: false,
      message: 'Biometric data or face data is required'
    });
  }

  next();
}

/**
 * Sanitizes input objects in req.body, req.query, req.params.
 */
function sanitizeInput(req, res, next) {
  const sanitize = obj => {
    if (typeof obj !== 'object' || obj === null) return;

    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = obj[key]
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<[^>]+>/g, '')
          .trim();
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitize(obj[key]);
      }
    }
  };

  if (req.body) sanitize(req.body);
  if (req.query) sanitize(req.query);
  if (req.params) sanitize(req.params);

  next();
}

module.exports = {
  validate,
  validateObjectId,
  validateEmail,
  validateEmailDomain,
  validatePassword,
  validateDateRange,
  validateRollNumber,
  validatePhone,
  validateAttendanceData,
  validateQRGeneration,
  validateOnlineSession,
  validateODRequest,
  validateSubjectData,
  validateFileUpload,
  validatePagination,
  validateBiometricData,
  sanitizeInput,
};