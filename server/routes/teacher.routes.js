const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getProfile,
  updateProfile,
  startSession,
  endSession,
  getActiveSessions,
  getSessionById,
  generateQRCodes,
  getSessionAttendance,
  markManualAttendance,
  updateAttendanceStatus,
  getSubjects,
  getSubjectById,
  getStudentsBySubject,
  getStudentById,
  getClassesByTeacher,
  getClassById,
  getTimetable,
  getODRequests,
  reviewODRequest,
  getODRequestById,
  exportAttendance,
  getAttendanceAnalytics,
  getAttendanceByDateRange,
  getLowAttendanceStudents,
  sendAttendanceReminder,
  getNotifications,
  markNotificationRead,
  getSessionHistory
} = require('../controllers/teacher.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Protect all routes and ensure teacher role
router.use(protect);
router.use(authorize('teacher'));

/**
 * RESTful, frontend-aligned, and protected teacher routes.
 * Prefixes are /api/teacher/...
 */

// ------- Profile -------
router
  .route('/profile')
  .get(getProfile)
  .put(updateProfile);

// ------- Dashboard -------
router.get('/dashboard', getDashboard);

// ------- Sessions -------
router
  .route('/session')
  .post(startSession); // POST /api/teacher/session (RESTful: create session)

router
  .route('/session/generate-qr')
  .post(generateQRCodes); // POST /api/teacher/session/generate-qr (from frontend: generate QR)

router
  .route('/session/:sessionId')
  .get(getSessionById)
  .patch(endSession); // PATCH /api/teacher/session/:sessionId (RESTful: update/end session)

router.get('/sessions/active', getActiveSessions);
router.get('/sessions/history', getSessionHistory);

// ------- Attendance (session-level) -------
router.get('/session/:sessionId/attendance', getSessionAttendance);

// ------- Attendance (general) -------
router
  .route('/attendance/manual')
  .post(markManualAttendance);

router
  .route('/attendance/:attendanceId')
  .put(updateAttendanceStatus);

router.get('/attendance/export', exportAttendance);
router.get('/attendance/analytics', getAttendanceAnalytics);
router.get('/attendance/date-range', getAttendanceByDateRange);
router.get('/attendance/low', getLowAttendanceStudents);

router
  .route('/attendance/reminder/:studentId')
  .post(sendAttendanceReminder);

// ------- Subjects -------
router
  .route('/subjects')
  .get(getSubjects);

router
  .route('/subjects/:subjectId')
  .get(getSubjectById); // RESTful: get details of subject

router
  .route('/subjects/:subjectId/students')
  .get(getStudentsBySubject); // /api/teacher/subjects/:subjectId/students

// ------- Students -------
router
  .route('/students/:studentId')
  .get(getStudentById); // /api/teacher/students/:studentId

// ------- Classes -------
router
  .route('/classes')
  .get(getClassesByTeacher);

router
  .route('/classes/:classId')
  .get(getClassById);

router.get('/timetable', getTimetable);

// ------- OD Requests -------
router
  .route('/od-requests')
  .get(getODRequests);

router
  .route('/od-requests/:requestId')
  .get(getODRequestById)
  .post(reviewODRequest); // POST /api/teacher/od-requests/:requestId (review/approve/reject)

// ------- Notifications -------
router
  .route('/notifications')
  .get(getNotifications);

router
  .route('/notifications/:notificationId/read')
  .put(markNotificationRead);

module.exports = router;