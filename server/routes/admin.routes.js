const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getStats,
  getSystemHealth,
  
  // User Management
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  resetUserPassword,
  
  // Subject Management
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  assignTeacherToSubject,
  removeTeacherFromSubject,
  
  // Class Management
  getClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
  addStudentToClass,
  removeStudentFromClass,
  addSubjectToClass,
  removeSubjectFromClass,
  assignClassTeacher,
  
  // Session Management
  getAllSessions,
  getSessionById,
  deleteSession,
  
  // Attendance Management
  getAllAttendance,
  getAttendanceById,
  updateAttendance,
  deleteAttendance,
  getAttendanceReport,
  exportAllAttendance,
  
  // OD Request Management
  getAllODRequests,
  getODRequestById,
  reviewODRequest,
  bulkApproveODRequests,
  bulkRejectODRequests,
  
  // Analytics
  getAnalytics,
  getAttendanceAnalytics,
  getDepartmentAnalytics,
  getSubjectAnalytics,
  
  // Notifications
  getNotifications,
  createNotification,
  sendBulkNotification,
  
  // Reports
  generateReport,
  exportReport,
  
  // Settings
  getSettings,
  updateSettings
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Apply authentication and admin role to all routes
router.use(protect);
router.use(authorize('admin'));

// ==================== Dashboard & Stats ====================

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get admin dashboard data
 * @access  Private (Admin)
 */
router.get('/dashboard', getDashboard);

/**
 * @route   GET /api/admin/stats
 * @desc    Get system statistics
 * @access  Private (Admin)
 */
router.get('/stats', getStats);

/**
 * @route   GET /api/admin/health
 * @desc    Get system health status
 * @access  Private (Admin)
 */
router.get('/health', getSystemHealth);

// ==================== User Management ====================

/**
 * @route   GET /api/admin/users
 * @desc    Get all users (with filters)
 * @access  Private (Admin)
 */
router.get('/users', getUsers);

/**
 * @route   GET /api/admin/users/:userId
 * @desc    Get user by ID
 * @access  Private (Admin)
 */
router.get('/users/:userId', getUserById);

/**
 * @route   POST /api/admin/users
 * @desc    Create new user
 * @access  Private (Admin)
 */
router.post('/users', createUser);

/**
 * @route   PUT /api/admin/users/:userId
 * @desc    Update user
 * @access  Private (Admin)
 */
router.put('/users/:userId', updateUser);

/**
 * @route   DELETE /api/admin/users/:userId
 * @desc    Delete user
 * @access  Private (Admin)
 */
router.delete('/users/:userId', deleteUser);

/**
 * @route   PATCH /api/admin/users/:userId/toggle-status
 * @desc    Activate/Deactivate user
 * @access  Private (Admin)
 */
router.patch('/users/:userId/toggle-status', toggleUserStatus);

/**
 * @route   POST /api/admin/users/:userId/reset-password
 * @desc    Reset user password
 * @access  Private (Admin)
 */
router.post('/users/:userId/reset-password', resetUserPassword);

// ==================== Subject Management ====================

/**
 * @route   GET /api/admin/subjects
 * @desc    Get all subjects
 * @access  Private (Admin)
 */
router.get('/subjects', getSubjects);

/**
 * @route   GET /api/admin/subjects/:subjectId
 * @desc    Get subject by ID
 * @access  Private (Admin)
 */
router.get('/subjects/:subjectId', getSubjectById);

/**
 * @route   POST /api/admin/subjects
 * @desc    Create new subject
 * @access  Private (Admin)
 */
router.post('/subjects', createSubject);

/**
 * @route   PUT /api/admin/subjects/:subjectId
 * @desc    Update subject
 * @access  Private (Admin)
 */
router.put('/subjects/:subjectId', updateSubject);

/**
 * @route   DELETE /api/admin/subjects/:subjectId
 * @desc    Delete subject
 * @access  Private (Admin)
 */
router.delete('/subjects/:subjectId', deleteSubject);

/**
 * @route   POST /api/admin/subjects/:subjectId/assign-teacher
 * @desc    Assign teacher to subject
 * @access  Private (Admin)
 */
router.post('/subjects/:subjectId/assign-teacher', assignTeacherToSubject);

/**
 * @route   DELETE /api/admin/subjects/:subjectId/remove-teacher/:teacherId
 * @desc    Remove teacher from subject
 * @access  Private (Admin)
 */
router.delete('/subjects/:subjectId/remove-teacher/:teacherId', removeTeacherFromSubject);

// ==================== Class Management ====================

/**
 * @route   GET /api/admin/classes
 * @desc    Get all classes
 * @access  Private (Admin)
 */
router.get('/classes', getClasses);

/**
 * @route   GET /api/admin/classes/:classId
 * @desc    Get class by ID
 * @access  Private (Admin)
 */
router.get('/classes/:classId', getClassById);

/**
 * @route   POST /api/admin/classes
 * @desc    Create new class
 * @access  Private (Admin)
 */
router.post('/classes', createClass);

/**
 * @route   PUT /api/admin/classes/:classId
 * @desc    Update class
 * @access  Private (Admin)
 */
router.put('/classes/:classId', updateClass);

/**
 * @route   DELETE /api/admin/classes/:classId
 * @desc    Delete class
 * @access  Private (Admin)
 */
router.delete('/classes/:classId', deleteClass);

/**
 * @route   POST /api/admin/classes/:classId/add-student
 * @desc    Add student to class
 * @access  Private (Admin)
 */
router.post('/classes/:classId/add-student', addStudentToClass);

/**
 * @route   DELETE /api/admin/classes/:classId/remove-student/:studentId
 * @desc    Remove student from class
 * @access  Private (Admin)
 */
router.delete('/classes/:classId/remove-student/:studentId', removeStudentFromClass);

/**
 * @route   POST /api/admin/classes/:classId/add-subject
 * @desc    Add subject to class
 * @access  Private (Admin)
 */
router.post('/classes/:classId/add-subject', addSubjectToClass);

/**
 * @route   DELETE /api/admin/classes/:classId/remove-subject/:subjectId
 * @desc    Remove subject from class
 * @access  Private (Admin)
 */
router.delete('/classes/:classId/remove-subject/:subjectId', removeSubjectFromClass);

/**
 * @route   POST /api/admin/classes/:classId/assign-teacher
 * @desc    Assign class teacher
 * @access  Private (Admin)
 */
router.post('/classes/:classId/assign-teacher', assignClassTeacher);

// ==================== Session Management ====================

/**
 * @route   GET /api/admin/sessions
 * @desc    Get all sessions
 * @access  Private (Admin)
 */
router.get('/sessions', getAllSessions);

/**
 * @route   GET /api/admin/sessions/:sessionId
 * @desc    Get session by ID
 * @access  Private (Admin)
 */
router.get('/sessions/:sessionId', getSessionById);

/**
 * @route   DELETE /api/admin/sessions/:sessionId
 * @desc    Delete session
 * @access  Private (Admin)
 */
router.delete('/sessions/:sessionId', deleteSession);

// ==================== Attendance Management ====================

/**
 * @route   GET /api/admin/attendance
 * @desc    Get all attendance records
 * @access  Private (Admin)
 */
router.get('/attendance', getAllAttendance);

/**
 * @route   GET /api/admin/attendance/:attendanceId
 * @desc    Get attendance by ID
 * @access  Private (Admin)
 */
router.get('/attendance/:attendanceId', getAttendanceById);

/**
 * @route   PUT /api/admin/attendance/:attendanceId
 * @desc    Update attendance
 * @access  Private (Admin)
 */
router.put('/attendance/:attendanceId', updateAttendance);

/**
 * @route   DELETE /api/admin/attendance/:attendanceId
 * @desc    Delete attendance record
 * @access  Private (Admin)
 */
router.delete('/attendance/:attendanceId', deleteAttendance);

/**
 * @route   GET /api/admin/attendance/report
 * @desc    Get attendance report
 * @access  Private (Admin)
 */
router.get('/attendance/report', getAttendanceReport);

/**
 * @route   GET /api/admin/attendance/export
 * @desc    Export all attendance data
 * @access  Private (Admin)
 */
router.get('/attendance/export', exportAllAttendance);

// ==================== OD Request Management ====================

/**
 * @route   GET /api/admin/od-requests
 * @desc    Get all OD requests
 * @access  Private (Admin)
 */
router.get('/od-requests', getAllODRequests);

/**
 * @route   GET /api/admin/od-requests/:requestId
 * @desc    Get OD request by ID
 * @access  Private (Admin)
 */
router.get('/od-requests/:requestId', getODRequestById);

/**
 * @route   POST /api/admin/od-requests/:requestId/review
 * @desc    Review OD request
 * @access  Private (Admin)
 */
router.post('/od-requests/:requestId/review', reviewODRequest);

/**
 * @route   POST /api/admin/od-requests/bulk-approve
 * @desc    Bulk approve OD requests
 * @access  Private (Admin)
 */
router.post('/od-requests/bulk-approve', bulkApproveODRequests);

/**
 * @route   POST /api/admin/od-requests/bulk-reject
 * @desc    Bulk reject OD requests
 * @access  Private (Admin)
 */
router.post('/od-requests/bulk-reject', bulkRejectODRequests);

// ==================== Analytics ====================

/**
 * @route   GET /api/admin/analytics
 * @desc    Get overall system analytics
 * @access  Private (Admin)
 */
router.get('/analytics', getAnalytics);

/**
 * @route   GET /api/admin/analytics/attendance
 * @desc    Get attendance analytics
 * @access  Private (Admin)
 */
router.get('/analytics/attendance', getAttendanceAnalytics);

/**
 * @route   GET /api/admin/analytics/department
 * @desc    Get department-wise analytics
 * @access  Private (Admin)
 */
router.get('/analytics/department', getDepartmentAnalytics);

/**
 * @route   GET /api/admin/analytics/subject
 * @desc    Get subject-wise analytics
 * @access  Private (Admin)
 */
router.get('/analytics/subject', getSubjectAnalytics);

// ==================== Notifications ====================

/**
 * @route   GET /api/admin/notifications
 * @desc    Get all notifications
 * @access  Private (Admin)
 */
router.get('/notifications', getNotifications);

/**
 * @route   POST /api/admin/notifications
 * @desc    Create notification
 * @access  Private (Admin)
 */
router.post('/notifications', createNotification);

/**
 * @route   POST /api/admin/notifications/bulk
 * @desc    Send bulk notification
 * @access  Private (Admin)
 */
router.post('/notifications/bulk', sendBulkNotification);

// ==================== Reports ====================

/**
 * @route   POST /api/admin/reports/generate
 * @desc    Generate custom report
 * @access  Private (Admin)
 */
router.post('/reports/generate', generateReport);

/**
 * @route   GET /api/admin/reports/export
 * @desc    Export report
 * @access  Private (Admin)
 */
router.get('/reports/export', exportReport);

// ==================== Settings ====================

/**
 * @route   GET /api/admin/settings
 * @desc    Get system settings
 * @access  Private (Admin)
 */
router.get('/settings', getSettings);

/**
 * @route   PUT /api/admin/settings
 * @desc    Update system settings
 * @access  Private (Admin)
 */
router.put('/settings', updateSettings);

module.exports = router;