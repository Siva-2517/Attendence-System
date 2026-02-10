const { body, param, query } = require('express-validator');

/**
 * Validation rules for marking attendance
 */
const markAttendanceValidation = [
  body('studentId')
    .notEmpty().withMessage('Student ID is required')
    .isMongoId().withMessage('Invalid student ID format'),

  body('sessionId')
    .notEmpty().withMessage('Session ID is required')
    .isMongoId().withMessage('Invalid session ID format'),

  body('subjectId')
    .notEmpty().withMessage('Subject ID is required')
    .isMongoId().withMessage('Invalid subject ID format'),

  body('classId')
    .notEmpty().withMessage('Class ID is required')
    .isMongoId().withMessage('Invalid class ID format'),

  body('status')
    .optional()
    .isIn(['present', 'absent'])
    .withMessage('Status must be either present or absent'),

  body('method')
    .optional()
    .isIn(['manual', 'qr-code', 'online-poll', 'biometric'])
    .withMessage('Invalid attendance method'),

  body('presencePercentage')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Presence percentage must be between 0 and 100'),

  body('pollsAnswered')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Polls answered must be a non-negative integer'),

  body('pollsCorrect')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Polls correct must be a non-negative integer')
];

/**
 * Validation rules for bulk marking attendance
 */
const bulkMarkAttendanceValidation = [
  body('attendanceData')
    .notEmpty().withMessage('Attendance data is required')
    .isArray({ min: 1 }).withMessage('Attendance data must be an array with at least one record'),

  body('attendanceData.*.studentId')
    .notEmpty().withMessage('Student ID is required for all records')
    .isMongoId().withMessage('Invalid student ID format'),

  body('attendanceData.*.sessionId')
    .notEmpty().withMessage('Session ID is required for all records')
    .isMongoId().withMessage('Invalid session ID format'),

  body('attendanceData.*.status')
    .notEmpty().withMessage('Status is required for all records')
    .isIn(['present', 'absent']).withMessage('Status must be either present or absent')
];

/**
 * Validation rules for QR code scanning
 */
const scanQRValidation = [
  body('sessionId')
    .notEmpty().withMessage('Session ID is required')
    .isMongoId().withMessage('Invalid session ID format'),

  body('token')
    .notEmpty().withMessage('QR token is required')
    .isString().withMessage('Token must be a string'),

  body('biometricVerified')
    .notEmpty().withMessage('Biometric verification status is required')
    .isBoolean().withMessage('Biometric verification must be a boolean'),

  body('biometricData')
    .optional()
    .isString().withMessage('Biometric data must be a string'),

  body('faceData')
    .optional()
    .isString().withMessage('Face data must be a string')
];

/**
 * Validation rules for generating QR code
 */
const generateQRValidation = [
  body('subjectId')
    .notEmpty().withMessage('Subject ID is required')
    .isMongoId().withMessage('Invalid subject ID format'),

  body('className')
    .notEmpty().withMessage('Class name is required')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Class name must be between 1 and 50 characters'),

  body('rollNumberStart')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Roll number start must be a positive integer'),

  body('rollNumberEnd')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Roll number end must be a positive integer')
    .custom((value, { req }) => {
      if (req.body.rollNumberStart && value < req.body.rollNumberStart) {
        throw new Error('Roll number end must be greater than or equal to start');
      }
      return true;
    })
];

/**
 * Validation rules for starting online session
 */
const startOnlineSessionValidation = [
  body('subjectId')
    .notEmpty().withMessage('Subject ID is required')
    .isMongoId().withMessage('Invalid subject ID format'),

  body('duration')
    .notEmpty().withMessage('Duration is required')
    .isInt({ min: 15, max: 180 })
    .withMessage('Duration must be between 15 and 180 minutes'),

  body('pollQuestions')
    .optional()
    .isArray({ min: 5 })
    .withMessage('At least 5 poll questions are required'),

  body('pollQuestions.*.question')
    .notEmpty().withMessage('Question text is required for all poll questions'),

  body('pollQuestions.*.options')
    .isArray({ min: 2, max: 6 })
    .withMessage('Each question must have between 2 and 6 options'),

  body('pollQuestions.*.correctAnswer')
    .notEmpty().withMessage('Correct answer is required for all poll questions')
];

/**
 * Validation rules for joining online session
 */
const joinOnlineSessionValidation = [
  body('sessionId')
    .notEmpty().withMessage('Session ID is required')
    .isMongoId().withMessage('Invalid session ID format')
];

/**
 * Validation rules for submitting poll answer
 */
const submitPollAnswerValidation = [
  body('sessionId')
    .notEmpty().withMessage('Session ID is required')
    .isMongoId().withMessage('Invalid session ID format'),

  body('questionId')
    .notEmpty().withMessage('Question ID is required')
    .isMongoId().withMessage('Invalid question ID format'),

  body('answer')
    .notEmpty().withMessage('Answer is required')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Answer cannot be empty')
];

/**
 * Validation rules for getting attendance summary
 */
const getAttendanceSummaryValidation = [
  param('studentId')
    .optional()
    .isMongoId().withMessage('Invalid student ID format'),

  param('subjectId')
    .optional()
    .isMongoId().withMessage('Invalid subject ID format'),

  query('startDate')
    .optional()
    .isISO8601().withMessage('Start date must be a valid date'),

  query('endDate')
    .optional()
    .isISO8601().withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (req.query.startDate && new Date(value) < new Date(req.query.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    })
];

/**
 * Validation rules for getting attendance records
 */
const getAttendanceRecordsValidation = [
  query('studentId')
    .optional()
    .isMongoId().withMessage('Invalid student ID format'),

  query('subjectId')
    .optional()
    .isMongoId().withMessage('Invalid subject ID format'),

  query('classId')
    .optional()
    .isMongoId().withMessage('Invalid class ID format'),

  query('sessionId')
    .optional()
    .isMongoId().withMessage('Invalid session ID format'),

  query('status')
    .optional()
    .isIn(['present', 'absent'])
    .withMessage('Status must be either present or absent'),

  query('method')
    .optional()
    .isIn(['manual', 'qr-code', 'online-poll', 'biometric'])
    .withMessage('Invalid attendance method'),

  query('startDate')
    .optional()
    .isISO8601().withMessage('Start date must be a valid date'),

  query('endDate')
    .optional()
    .isISO8601().withMessage('End date must be a valid date'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

/**
 * Validation rules for updating attendance
 */
const updateAttendanceValidation = [
  param('attendanceId')
    .notEmpty().withMessage('Attendance ID is required')
    .isMongoId().withMessage('Invalid attendance ID format'),

  body('status')
    .optional()
    .isIn(['present', 'absent'])
    .withMessage('Status must be either present or absent'),

  body('remarks')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Remarks must not exceed 500 characters')
];

/**
 * Validation rules for deleting attendance
 */
const deleteAttendanceValidation = [
  param('attendanceId')
    .notEmpty().withMessage('Attendance ID is required')
    .isMongoId().withMessage('Invalid attendance ID format')
];

/**
 * Validation rules for requesting OD (On-Duty)
 */
const requestODValidation = [
  body('subjectId')
    .notEmpty().withMessage('Subject ID is required')
    .isMongoId().withMessage('Invalid subject ID format'),

  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Date must be a valid date')
    .custom((value) => {
      const requestDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (requestDate < today) {
        throw new Error('Cannot request OD for past dates');
      }
      return true;
    }),

  body('reason')
    .notEmpty().withMessage('Reason is required')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Reason must be between 10 and 500 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),

  body('attachments')
    .optional()
    .isArray()
    .withMessage('Attachments must be an array')
];

/**
 * Validation rules for reviewing OD request
 */
const reviewODRequestValidation = [
  param('requestId')
    .notEmpty().withMessage('Request ID is required')
    .isMongoId().withMessage('Invalid request ID format'),

  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['Approved', 'Rejected'])
    .withMessage('Status must be either Approved or Rejected'),

  body('reviewComments')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Review comments must not exceed 500 characters')
];

/**
 * Validation rules for getting OD requests
 */
const getODRequestsValidation = [
  query('studentId')
    .optional()
    .isMongoId().withMessage('Invalid student ID format'),

  query('status')
    .optional()
    .isIn(['Pending', 'Approved', 'Rejected'])
    .withMessage('Status must be Pending, Approved, or Rejected'),

  query('startDate')
    .optional()
    .isISO8601().withMessage('Start date must be a valid date'),

  query('endDate')
    .optional()
    .isISO8601().withMessage('End date must be a valid date')
];

/**
 * Validation rules for getting attendance analytics
 */
const getAttendanceAnalyticsValidation = [
  query('subjectId')
    .optional()
    .isMongoId().withMessage('Invalid subject ID format'),

  query('classId')
    .optional()
    .isMongoId().withMessage('Invalid class ID format'),

  query('studentId')
    .optional()
    .isMongoId().withMessage('Invalid student ID format'),

  query('startDate')
    .optional()
    .isISO8601().withMessage('Start date must be a valid date'),

  query('endDate')
    .optional()
    .isISO8601().withMessage('End date must be a valid date'),

  query('groupBy')
    .optional()
    .isIn(['day', 'week', 'month', 'subject', 'student'])
    .withMessage('Invalid groupBy value')
];

/**
 * Validation rules for downloading attendance report
 */
const downloadReportValidation = [
  query('subjectId')
    .notEmpty().withMessage('Subject ID is required')
    .isMongoId().withMessage('Invalid subject ID format'),

  query('startDate')
    .notEmpty().withMessage('Start date is required')
    .isISO8601().withMessage('Start date must be a valid date'),

  query('endDate')
    .notEmpty().withMessage('End date is required')
    .isISO8601().withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (new Date(value) < new Date(req.query.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),

  query('format')
    .optional()
    .isIn(['csv', 'excel', 'pdf'])
    .withMessage('Format must be csv, excel, or pdf')
];

/**
 * Validation rules for getting low attendance students
 */
const getLowAttendanceStudentsValidation = [
  query('threshold')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Threshold must be between 0 and 100'),

  query('subjectId')
    .optional()
    .isMongoId().withMessage('Invalid subject ID format'),

  query('classId')
    .optional()
    .isMongoId().withMessage('Invalid class ID format')
];

/**
 * Validation rules for getting attendance trends
 */
const getAttendanceTrendsValidation = [
  param('studentId')
    .notEmpty().withMessage('Student ID is required')
    .isMongoId().withMessage('Invalid student ID format'),

  param('subjectId')
    .notEmpty().withMessage('Subject ID is required')
    .isMongoId().withMessage('Invalid subject ID format'),

  query('days')
    .optional()
    .isInt({ min: 7, max: 365 })
    .withMessage('Days must be between 7 and 365')
];

/**
 * Validation rules for session management
 */
const sessionValidation = [
  param('sessionId')
    .notEmpty().withMessage('Session ID is required')
    .isMongoId().withMessage('Invalid session ID format')
];

/**
 * Validation rules for getting defaulters list
 */
const getDefaultersValidation = [
  query('subjectId')
    .optional()
    .isMongoId().withMessage('Invalid subject ID format'),

  query('threshold')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Threshold must be between 0 and 100'),

  query('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

  query('year')
    .optional()
    .isIn(['First Year', 'Second Year', 'Third Year', 'Fourth Year'])
    .withMessage('Invalid year value')
];

/**
 * Custom validator to check if session is active
 */
const checkSessionActive = async (req, res, next) => {
  try {
    const Session = require('../models/Session');
    const sessionId = req.body.sessionId || req.params.sessionId;

    if (!sessionId) return next();

    const session = await Session.findById(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    if (session.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Session is not active'
      });
    }

    req.session = session;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Custom validator to check if attendance already exists
 */
const checkAttendanceExists = async (req, res, next) => {
  try {
    const Attendance = require('../models/Attendance');
    const { studentId, sessionId } = req.body;

    if (!studentId || !sessionId) return next();

    const existingAttendance = await Attendance.findOne({
      student: studentId,
      session: sessionId
    });

    if (existingAttendance) {
      return res.status(400).json({
        success: false,
        message: 'Attendance already marked for this session'
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Custom validator to verify biometric data
 */
const verifyBiometricData = async (req, res, next) => {
  try {
    const { biometricVerified, biometricData, faceData } = req.body;

    if (!biometricVerified) {
      return res.status(403).json({
        success: false,
        message: 'Biometric verification is required'
      });
    }

    if (!biometricData && !faceData) {
      return res.status(400).json({
        success: false,
        message: 'Either biometric data or face data is required'
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Validation rules for manual attendance correction
 */
const manualAttendanceCorrectionValidation = [
  body('attendanceId')
    .notEmpty().withMessage('Attendance ID is required')
    .isMongoId().withMessage('Invalid attendance ID format'),

  body('newStatus')
    .notEmpty().withMessage('New status is required')
    .isIn(['present', 'absent']).withMessage('Status must be either present or absent'),

  body('reason')
    .notEmpty().withMessage('Reason for correction is required')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Reason must be between 10 and 500 characters')
];

/**
 * Validation rules for exporting attendance data
 */
const exportAttendanceValidation = [
  query('subjectId')
    .optional()
    .isMongoId().withMessage('Invalid subject ID format'),

  query('classId')
    .optional()
    .isMongoId().withMessage('Invalid class ID format'),

  query('startDate')
    .notEmpty().withMessage('Start date is required')
    .isISO8601().withMessage('Start date must be a valid date'),

  query('endDate')
    .notEmpty().withMessage('End date is required')
    .isISO8601().withMessage('End date must be a valid date'),

  query('format')
    .notEmpty().withMessage('Export format is required')
    .isIn(['csv', 'excel', 'pdf'])
    .withMessage('Format must be csv, excel, or pdf')
];

module.exports = {
  markAttendanceValidation,
  bulkMarkAttendanceValidation,
  scanQRValidation,
  generateQRValidation,
  startOnlineSessionValidation,
  joinOnlineSessionValidation,
  submitPollAnswerValidation,
  getAttendanceSummaryValidation,
  getAttendanceRecordsValidation,
  updateAttendanceValidation,
  deleteAttendanceValidation,
  requestODValidation,
  reviewODRequestValidation,
  getODRequestsValidation,
  getAttendanceAnalyticsValidation,
  downloadReportValidation,
  getLowAttendanceStudentsValidation,
  getAttendanceTrendsValidation,
  sessionValidation,
  getDefaultersValidation,
  checkSessionActive,
  checkAttendanceExists,
  verifyBiometricData,
  manualAttendanceCorrectionValidation,
  exportAttendanceValidation
};