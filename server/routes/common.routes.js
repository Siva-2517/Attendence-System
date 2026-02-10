const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getUnreadCount,
  getSubjects,
  getClasses,
  getHolidays,
  getAnnouncements,
  searchUsers,
  getCalendar,
  getTimetable,
  getDepartments,
  getSemesters,
  getAcademicYears
} = require('../controllers/common.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

// ==================== Profile Routes (Protected) ====================

/**
 * @route   GET /api/common/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', protect, getProfile);

/**
 * @route   PUT /api/common/profile
 * @desc    Update current user profile
 * @access  Private
 */
router.put('/profile', protect, updateProfile);

/**
 * @route   POST /api/common/profile/image
 * @desc    Upload profile image
 * @access  Private
 */
router.post('/profile/image', protect, upload.single('profileImage'), uploadProfileImage);

/**
 * @route   PUT /api/common/password
 * @desc    Change password
 * @access  Private
 */
router.put('/password', protect, changePassword);

// ==================== Notification Routes (Protected) ====================

/**
 * @route   GET /api/common/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get('/notifications', protect, getNotifications);

/**
 * @route   GET /api/common/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get('/notifications/unread-count', protect, getUnreadCount);

/**
 * @route   PUT /api/common/notifications/:notificationId/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.put('/notifications/:notificationId/read', protect, markNotificationRead);

/**
 * @route   PUT /api/common/notifications/mark-all-read
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/notifications/mark-all-read', protect, markAllNotificationsRead);

/**
 * @route   DELETE /api/common/notifications/:notificationId
 * @desc    Delete notification
 * @access  Private
 */
router.delete('/notifications/:notificationId', protect, deleteNotification);

// ==================== Public/General Routes ====================

/**
 * @route   GET /api/common/subjects
 * @desc    Get all subjects (optional auth)
 * @access  Public/Private
 */
router.get('/subjects', optionalAuth, getSubjects);

/**
 * @route   GET /api/common/classes
 * @desc    Get all classes (optional auth)
 * @access  Public/Private
 */
router.get('/classes', optionalAuth, getClasses);

/**
 * @route   GET /api/common/departments
 * @desc    Get all departments
 * @access  Public
 */
router.get('/departments', getDepartments);

/**
 * @route   GET /api/common/semesters
 * @desc    Get all semesters
 * @access  Public
 */
router.get('/semesters', getSemesters);

/**
 * @route   GET /api/common/academic-years
 * @desc    Get academic years
 * @access  Public
 */
router.get('/academic-years', getAcademicYears);

/**
 * @route   GET /api/common/holidays
 * @desc    Get holidays list
 * @access  Public
 */
router.get('/holidays', getHolidays);

/**
 * @route   GET /api/common/announcements
 * @desc    Get announcements
 * @access  Public
 */
router.get('/announcements', getAnnouncements);

// ==================== Search Routes (Protected) ====================

/**
 * @route   GET /api/common/search/users
 * @desc    Search users (students/teachers)
 * @access  Private
 */
router.get('/search/users', protect, searchUsers);

// ==================== Calendar & Timetable Routes (Protected) ====================

/**
 * @route   GET /api/common/calendar
 * @desc    Get calendar events
 * @access  Private
 */
router.get('/calendar', protect, getCalendar);

/**
 * @route   GET /api/common/timetable
 * @desc    Get timetable for user
 * @access  Private
 */
router.get('/timetable', protect, getTimetable);

// ==================== System Info Routes ====================

/**
 * @route   GET /api/common/version
 * @desc    Get API version
 * @access  Public
 */
router.get('/version', (req, res) => {
  res.json({
    success: true,
    version: '1.0.0',
    apiVersion: 'v1',
    environment: process.env.NODE_ENV || 'development'
  });
});

/**
 * @route   GET /api/common/health
 * @desc    Health check endpoint
 * @access  Public
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
    }
  });
});

/**
 * @route   GET /api/common/ping
 * @desc    Simple ping endpoint
 * @access  Public
 */
router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'pong',
    timestamp: Date.now()
  });
});

module.exports = router;