const { body, param, query } = require('express-validator');

/**
 * Validation rules for creating a user
 */
const createUserValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s.]+$/).withMessage('Name can only contain letters, spaces, and periods'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),

  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['student', 'teacher', 'admin']).withMessage('Role must be either student, teacher, or admin'),

  body('phone')
    .optional()
    .trim()
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Please provide a valid Indian phone number'),

  body('rollNumber')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Roll number is required for students'),

  body('employeeId')
    .if(body('role').equals('teacher'))
    .notEmpty().withMessage('Employee ID is required for teachers'),

  body('department')
    .if(body('role').isIn(['student', 'teacher']))
    .notEmpty().withMessage('Department is required'),

  body('year')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Year is required for students'),

  body('section')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Section is required for students')
];

/**
 * Validation rules for updating a user
 */
const updateUserValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format'),

  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s.]+$/).withMessage('Name can only contain letters, spaces, and periods'),

  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('phone')
    .optional()
    .trim()
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Please provide a valid Indian phone number'),

  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean value'),

  body('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

  body('year')
    .optional()
    .isIn(['First Year', 'Second Year', 'Third Year', 'Fourth Year']).withMessage('Invalid year value'),

  body('section')
    .optional()
    .matches(/^[A-Z]$/).withMessage('Section must be a single uppercase letter'),

  body('qualification')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Qualification must not exceed 200 characters'),

  body('experience')
    .optional()
    .isInt({ min: 0, max: 50 }).withMessage('Experience must be between 0 and 50 years')
];

/**
 * Validation rules for deleting a user
 */
const deleteUserValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format')
];

/**
 * Validation rules for getting user by ID
 */
const getUserValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format')
];

/**
 * Validation rules for getting users list
 */
const getUsersListValidation = [
  query('role')
    .optional()
    .isIn(['student', 'teacher', 'admin']).withMessage('Role must be either student, teacher, or admin'),

  query('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

  query('year')
    .optional()
    .isIn(['First Year', 'Second Year', 'Third Year', 'Fourth Year']).withMessage('Invalid year value'),

  query('section')
    .optional()
    .matches(/^[A-Z]$/).withMessage('Section must be a single uppercase letter'),

  query('search')
    .optional()
    .trim()
    .isLength({ min: 1 }).withMessage('Search query must not be empty'),

  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),

  query('sortBy')
    .optional()
    .isIn(['name', 'email', 'rollNumber', 'createdAt', 'department']).withMessage('Invalid sort field'),

  query('order')
    .optional()
    .isIn(['asc', 'desc']).withMessage('Order must be either asc or desc')
];

/**
 * Validation rules for bulk user upload
 */
const bulkUploadValidation = [
  body('users')
    .notEmpty().withMessage('Users array is required')
    .isArray({ min: 1 }).withMessage('Users must be an array with at least one user'),

  body('users.*.name')
    .trim()
    .notEmpty().withMessage('Name is required for all users'),

  body('users.*.email')
    .trim()
    .notEmpty().withMessage('Email is required for all users')
    .isEmail().withMessage('Valid email is required for all users'),

  body('users.*.role')
    .notEmpty().withMessage('Role is required for all users')
    .isIn(['student', 'teacher']).withMessage('Role must be either student or teacher for bulk upload')
];

/**
 * Validation rules for updating user permissions
 */
const updatePermissionsValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format'),

  body('canUpdateAttendance')
    .optional()
    .isBoolean().withMessage('canUpdateAttendance must be a boolean value'),

  body('canViewReports')
    .optional()
    .isBoolean().withMessage('canViewReports must be a boolean value'),

  body('canManageStudents')
    .optional()
    .isBoolean().withMessage('canManageStudents must be a boolean value')
];

/**
 * Validation rules for resetting user password
 */
const resetUserPasswordValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6, max: 50 }).withMessage('Password must be between 6 and 50 characters')
];

/**
 * Validation rules for user statistics
 */
const getUserStatisticsValidation = [
  query('role')
    .optional()
    .isIn(['student', 'teacher', 'admin']).withMessage('Role must be either student, teacher, or admin'),

  query('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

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
 * Validation rules for searching users
 */
const searchUsersValidation = [
  query('query')
    .notEmpty().withMessage('Search query is required')
    .trim()
    .isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),

  query('role')
    .optional()
    .isIn(['student', 'teacher', 'admin']).withMessage('Role must be either student, teacher, or admin'),

  query('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided')
];

/**
 * Validation rules for activating/deactivating user
 */
const toggleUserStatusValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format'),

  body('isActive')
    .notEmpty().withMessage('isActive status is required')
    .isBoolean().withMessage('isActive must be a boolean value')
];

/**
 * Validation rules for updating student details
 */
const updateStudentDetailsValidation = [
  param('studentId')
    .notEmpty().withMessage('Student ID is required')
    .isMongoId().withMessage('Invalid student ID format'),

  body('rollNumber')
    .optional()
    .trim()
    .notEmpty().withMessage('Roll number cannot be empty if provided')
    .matches(/^[A-Z0-9]+$/).withMessage('Roll number must contain only uppercase letters and numbers'),

  body('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

  body('year')
    .optional()
    .isIn(['First Year', 'Second Year', 'Third Year', 'Fourth Year']).withMessage('Invalid year value'),

  body('section')
    .optional()
    .matches(/^[A-Z]$/).withMessage('Section must be a single uppercase letter'),

  body('class')
    .optional()
    .trim()
    .notEmpty().withMessage('Class cannot be empty if provided'),

  body('parentEmail')
    .optional()
    .trim()
    .isEmail().withMessage('Valid parent email is required'),

  body('parentPhone')
    .optional()
    .trim()
    .matches(/^(\+91)?[6-9]\d{9}$/).withMessage('Please provide a valid Indian phone number')
];

/**
 * Validation rules for updating teacher details
 */
const updateTeacherDetailsValidation = [
  param('teacherId')
    .notEmpty().withMessage('Teacher ID is required')
    .isMongoId().withMessage('Invalid teacher ID format'),

  body('employeeId')
    .optional()
    .trim()
    .notEmpty().withMessage('Employee ID cannot be empty if provided')
    .matches(/^[A-Z0-9]+$/).withMessage('Employee ID must contain only uppercase letters and numbers'),

  body('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

  body('qualification')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Qualification must not exceed 200 characters'),

  body('specialization')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Specialization must not exceed 100 characters'),

  body('experience')
    .optional()
    .isInt({ min: 0, max: 50 }).withMessage('Experience must be between 0 and 50 years'),

  body('canUpdateAttendance')
    .optional()
    .isBoolean().withMessage('canUpdateAttendance must be a boolean value')
];

/**
 * Validation rules for assigning subjects to teacher
 */
const assignSubjectsValidation = [
  param('teacherId')
    .notEmpty().withMessage('Teacher ID is required')
    .isMongoId().withMessage('Invalid teacher ID format'),

  body('subjectIds')
    .notEmpty().withMessage('Subject IDs are required')
    .isArray({ min: 1 }).withMessage('Subject IDs must be an array with at least one subject'),

  body('subjectIds.*')
    .isMongoId().withMessage('Each subject ID must be a valid MongoDB ID')
];

/**
 * Validation rules for enrolling students in class
 */
const enrollStudentsValidation = [
  param('classId')
    .notEmpty().withMessage('Class ID is required')
    .isMongoId().withMessage('Invalid class ID format'),

  body('studentIds')
    .notEmpty().withMessage('Student IDs are required')
    .isArray({ min: 1 }).withMessage('Student IDs must be an array with at least one student'),

  body('studentIds.*')
    .isMongoId().withMessage('Each student ID must be a valid MongoDB ID')
];

/**
 * Validation rules for user profile picture upload
 */
const uploadProfilePictureValidation = [
  param('userId')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('Invalid user ID format')
];

/**
 * Validation rules for getting user by roll number
 */
const getUserByRollNumberValidation = [
  param('rollNumber')
    .notEmpty().withMessage('Roll number is required')
    .trim()
    .matches(/^[A-Z0-9]+$/).withMessage('Roll number must contain only uppercase letters and numbers')
];

/**
 * Validation rules for getting user by employee ID
 */
const getUserByEmployeeIdValidation = [
  param('employeeId')
    .notEmpty().withMessage('Employee ID is required')
    .trim()
    .matches(/^[A-Z0-9]+$/).withMessage('Employee ID must contain only uppercase letters and numbers')
];

/**
 * Validation rules for getting users by department
 */
const getUsersByDepartmentValidation = [
  param('department')
    .notEmpty().withMessage('Department is required')
    .trim(),

  query('role')
    .optional()
    .isIn(['student', 'teacher']).withMessage('Role must be either student or teacher'),

  query('year')
    .optional()
    .isIn(['First Year', 'Second Year', 'Third Year', 'Fourth Year']).withMessage('Invalid year value')
];

/**
 * Custom validator to check if email already exists
 */
const checkEmailExists = async (req, res, next) => {
  try {
    // Do not convert this require to top-level, keeps models decoupled for testability
    const User = require('../models/User');
    const { email } = req.body;
    const userId = req.params.userId;

    if (!email) return next();

    const existingUser = await User.findOne({ email });

    if (existingUser && (!userId || existingUser._id.toString() !== userId)) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Custom validator to check if roll number already exists
 */
const checkRollNumberExists = async (req, res, next) => {
  try {
    const User = require('../models/User');
    const { rollNumber } = req.body;
    const studentId = req.params.studentId || req.params.userId;

    if (!rollNumber) return next();

    const existingStudent = await User.findOne({ rollNumber });

    if (existingStudent && (!studentId || existingStudent._id.toString() !== studentId)) {
      return res.status(400).json({
        success: false,
        message: 'Roll number already exists',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Custom validator to check if employee ID already exists
 */
const checkEmployeeIdExists = async (req, res, next) => {
  try {
    const User = require('../models/User');
    const { employeeId } = req.body;
    const teacherId = req.params.teacherId || req.params.userId;

    if (!employeeId) return next();

    const existingTeacher = await User.findOne({ employeeId });

    if (existingTeacher && (!teacherId || existingTeacher._id.toString() !== teacherId)) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID already exists',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Validation rules for exporting users
 */
const exportUsersValidation = [
  query('role')
    .optional()
    .isIn(['student', 'teacher']).withMessage('Role must be either student or teacher'),

  query('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty if provided'),

  query('format')
    .notEmpty().withMessage('Export format is required')
    .isIn(['csv', 'excel', 'pdf']).withMessage('Format must be either csv, excel, or pdf')
];

// Export only used validators
module.exports = {
  createUserValidation,
  updateUserValidation,
  deleteUserValidation,
  getUserValidation,
  getUsersListValidation,
  bulkUploadValidation,
  updatePermissionsValidation,
  resetUserPasswordValidation,
  getUserStatisticsValidation,
  searchUsersValidation,
  toggleUserStatusValidation,
  updateStudentDetailsValidation,
  updateTeacherDetailsValidation,
  assignSubjectsValidation,
  enrollStudentsValidation,
  uploadProfilePictureValidation,
  getUserByRollNumberValidation,
  getUserByEmployeeIdValidation,
  getUsersByDepartmentValidation,
  checkEmailExists,
  checkRollNumberExists,
  checkEmployeeIdExists,
  exportUsersValidation,
};