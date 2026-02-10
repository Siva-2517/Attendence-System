const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getProfile,
  updateProfile,
  markAttendanceQR,
  markAttendanceOnline,
  getAttendanceHistory,
  getAttendanceBySubject,
  getAttendanceStats,
  submitODRequest,
  getODRequests,
  getODRequestById,
  cancelODRequest,
  getTodayClasses,
  getSubjects,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getAttendanceReport
} = require('../controllers/student.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Apply authentication and student role to all routes
router.use(protect);
router.use(authorize('student'));

/**
 * @route   GET /api/student/dashboard
 * @desc    Get student dashboard data
 * @access  Private (Student)
 */
router.get('/dashboard', getDashboard);

/**
 * @route   GET /api/student/profile
 * @desc    Get student profile
 * @access  Private (Student)
 */
router.get('/profile', getProfile);

/**
 * @route   PUT /api/student/profile
 * @desc    Update student profile
 * @access  Private (Student)
 */
router.put('/profile', updateProfile);

// ==================== Attendance Routes ====================

/**
 * @route   POST /api/student/attendance/qr
 * @desc    Mark attendance using QR code
 * @access  Private (Student)
 */
router.post('/attendance/qr', markAttendanceQR);

/**
 * @route   POST /api/student/attendance/online
 * @desc    Mark attendance for online session
 * @access  Private (Student)
 */
router.post('/attendance/online', markAttendanceOnline);

/**
 * @route   GET /api/student/attendance/history
 * @desc    Get attendance history
 * @access  Private (Student)
 */
router.get('/attendance/history', getAttendanceHistory);

/**
 * @route   GET /api/student/attendance/subject/:subjectId
 * @desc    Get attendance for specific subject
 * @access  Private (Student)
 */
router.get('/attendance/subject/:subjectId', getAttendanceBySubject);

/**
 * @route   GET /api/student/attendance/stats
 * @desc    Get overall attendance statistics
 * @access  Private (Student)
 */
router.get('/attendance/stats', getAttendanceStats);

/**
 * @route   GET /api/student/attendance/report
 * @desc    Get downloadable attendance report
 * @access  Private (Student)
 */
router.get('/attendance/report', getAttendanceReport);

// ==================== OD Request Routes ====================

/**
 * @route   POST /api/student/od-request
 * @desc    Submit on-duty request
 * @access  Private (Student)
 */
router.post('/od-request', submitODRequest);

/**
 * @route   GET /api/student/od-requests
 * @desc    Get all OD requests
 * @access  Private (Student)
 */
router.get('/od-requests', getODRequests);

/**
 * @route   GET /api/student/od-request/:requestId
 * @desc    Get specific OD request by ID
 * @access  Private (Student)
 */
router.get('/od-request/:requestId', getODRequestById);

/**
 * @route   DELETE /api/student/od-request/:requestId
 * @desc    Cancel/delete OD request (only if pending)
 * @access  Private (Student)
 */
router.delete('/od-request/:requestId', cancelODRequest);

// ==================== Class & Subject Routes ====================

/**
 * @route   GET /api/student/classes/today
 * @desc    Get today's classes
 * @access  Private (Student)
 */
router.get('/classes/today', getTodayClasses);

/**
 * @route   GET /api/student/subjects
 * @desc    Get enrolled subjects
 * @access  Private (Student)
 */
router.get('/subjects', getSubjects);

// ==================== Notification Routes ====================

/**
 * @route   GET /api/student/notifications
 * @desc    Get student notifications
 * @access  Private (Student)
 */
router.get('/notifications', getNotifications);

/**
 * @route   PUT /api/student/notifications/:notificationId/read
 * @desc    Mark notification as read
 * @access  Private (Student)
 */
router.put('/notifications/:notificationId/read', markNotificationRead);

/**
 * @route   PUT /api/student/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private (Student)
 */
router.put('/notifications/read-all', markAllNotificationsRead);

module.exports = router;