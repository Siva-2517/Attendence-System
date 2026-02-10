/**
 * common.controller.js
 * Controller methods for common endpoints and dropdowns.
 * 
 * Route mapping should be done in the corresponding router file as below:
 * 
 * Example mapping (to be included in routes/common.routes.js):
 *   router.get('/subjects', getAllSubjects);
 *   router.get('/schedule', getSchedule);
 *   router.get('/departments', getDepartments);
 *   router.get('/years', getYears);
 *   router.get('/sections', getSections);
 *   router.post('/upload', uploadFile);
 *   router.get('/profile/:userId', getUserProfile);
 *   router.get('/users/search', searchUsers);
 *   router.get('/statistics', getStatistics);
 *   router.get('/announcements', getAnnouncements);
 */

const User = require('../models/User');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');

/**
 * GET /subjects
 * Description: Get all subjects, optionally filtered by department/year/section.
 */
async function getAllSubjects(req, res) {
  try {
    const { department, year, section } = req.query;
    const query = {};
    if (department) query.department = department;
    if (year) query.year = parseInt(year);
    if (section) query.section = section;

    const subjects = await Subject.find(query)
      .populate('teacherId', 'name email')
      .select('name code department year section credits');
    res.status(200).json({
      success: true,
      subjects
    });
  } catch (error) {
    console.error('Get all subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching subjects',
      error: error.message
    });
  }
}

/**
 * GET /schedule
 * Description: Get classes schedule, filtered by role and/or subject/date/department/teacher
 */
async function getSchedule(req, res) {
  try {
    const { date, subjectId, teacherId, department } = req.query;
    const userId = req.user.userId;
    const userRole = req.user.role;
    const query = {};

    // Filter by date
    if (date) {
      const targetDate = new Date(date);
      const nextDate = new Date(targetDate);
      nextDate.setDate(nextDate.getDate() + 1);
      query.date = { $gte: targetDate, $lt: nextDate };
    }

    // Role-based filtering
    if (userRole === 'teacher') {
      query.teacherId = userId;
    } else if (userRole === 'student') {
      // Get student's subjects
      const subjects = await Subject.find({ students: userId });
      query.subjectId = { $in: subjects.map(s => s._id) };
    }

    if (subjectId) query.subjectId = subjectId;
    if (teacherId) query.teacherId = teacherId;
    if (department) query.department = department;

    const classes = await Class.find(query)
      // .populate('subjectId', 'name code') // OLD: incorrect schema usage for this prompt
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name email')
      .sort({ date: 1, startTime: 1 });
    res.status(200).json({
      success: true,
      classes
    });
  } catch (error) {
    console.error('Get schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching schedule',
      error: error.message
    });
  }
}

/**
 * GET /departments
 * Description: Get unique list of departments from User collection.
 */
async function getDepartments(req, res) {
  try {
    const departments = await User.distinct('department', {
      department: { $exists: true, $ne: null }
    });
    res.status(200).json({
      success: true,
      departments: departments.sort()
    });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching departments',
      error: error.message
    });
  }
}

/**
 * GET /years
 * Description: Get list of year values of all students.
 */
async function getYears(req, res) {
  try {
    const years = await User.distinct('year', {
      role: 'student',
      year: { $exists: true, $ne: null }
    });
    res.status(200).json({
      success: true,
      years: years.sort()
    });
  } catch (error) {
    console.error('Get years error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching years',
      error: error.message
    });
  }
}

/**
 * GET /sections
 * Description: Get sections by department and/or year.
 */
async function getSections(req, res) {
  try {
    const { department, year } = req.query;
    const query = {
      role: 'student',
      section: { $exists: true, $ne: null }
    };
    if (department) query.department = department;
    if (year) query.year = parseInt(year);

    const sections = await User.distinct('section', query);
    res.status(200).json({
      success: true,
      sections: sections.sort()
    });
  } catch (error) {
    console.error('Get sections error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sections',
      error: error.message
    });
  }
}

/**
 * POST /upload
 * Description: Handle file upload (expects req.file, e.g. via multer middleware)
 */
async function uploadFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      fileUrl,
      fileName: req.file.filename,
      fileSize: req.file.size,
      mimeType: req.file.mimetype
    });
  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading file',
      error: error.message
    });
  }
}

/**
 * GET /profile/:userId
 * Description: Get user profile by ID, only if permitted.
 */
async function getUserProfile(req, res) {
  try {
    const { userId } = req.params;
    const requestingUserId = req.user.userId;
    const requestingUserRole = req.user.role;

    if (requestingUserId !== userId && requestingUserRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this profile'
      });
    }

    const user = await User.findById(userId).select('-password');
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
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile',
      error: error.message
    });
  }
}

/**
 * GET /users/search?query=...
 * Description: Search users by name/email/roll/empId with optional filters.
 */
async function searchUsers(req, res) {
  try {
    const { query, role, department } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters'
      });
    }

    const searchQuery = {
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { rollNumber: { $regex: query, $options: 'i' } },
        { employeeId: { $regex: query, $options: 'i' } }
      ],
      isActive: true
    };
    if (role) searchQuery.role = role;
    if (department) searchQuery.department = department;

    const users = await User.find(searchQuery)
      .select('name email rollNumber employeeId role department year section')
      .limit(20);
    res.status(200).json({
      success: true,
      users
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching users',
      error: error.message
    });
  }
}

/**
 * GET /statistics
 * Description: Dashboard statistics by type: attendance, subject, teacher, or student.
 */
async function getStatistics(req, res) {
  try {
    const { type, startDate, endDate, subjectId, studentId, teacherId } = req.query;
    let statistics = {};

    switch (type) {
      case 'attendance':
        statistics = await getAttendanceStatistics(startDate, endDate, subjectId, studentId);
        break;
      case 'subject':
        statistics = await getSubjectStatistics(subjectId);
        break;
      case 'teacher':
        statistics = await getTeacherStatistics(teacherId, startDate, endDate);
        break;
      case 'student':
        statistics = await getStudentStatistics(studentId);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid statistics type'
        });
    }
    res.status(200).json({
      success: true,
      statistics
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
}

// --- Statistics Helper Functions ---

async function getAttendanceStatistics(startDate, endDate, subjectId, studentId) {
  const query = {};
  if (startDate && endDate) {
    query.date = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }
  if (subjectId) query.subjectId = subjectId;
  if (studentId) query.studentId = studentId;

  // If you want to populate after aggregate, you have to do a separate find or aggregate-lookup; omitted for brevity.

  const stats = await Attendance.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalClasses: { $sum: 1 },
        totalPresent: { $sum: { $cond: ['$isPresent', 1, 0] } },
        totalAbsent: { $sum: { $cond: ['$isPresent', 0, 1] } }
      }
    },
    {
      $project: {
        totalClasses: 1,
        totalPresent: 1,
        totalAbsent: 1,
        percentage: {
          $multiply: [
            { $cond: [
              { $gt: ['$totalClasses', 0] },
              { $divide: ['$totalPresent', '$totalClasses'] },
              0
            ]},
            100
          ]
        }
      }
    }
  ]);

  return stats[0] || {
    totalClasses: 0,
    totalPresent: 0,
    totalAbsent: 0,
    percentage: 0
  };
}

async function getSubjectStatistics(subjectId) {
  const subject = await Subject.findById(subjectId)
    .populate('teacherId', 'name email')
    .populate('students', 'name rollNumber');
  if (!subject) throw new Error('Subject not found');
  const totalStudents = subject.students.length;
  const totalClasses = await Class.countDocuments({ subjectId });
  const attendanceRecords = await Attendance.find({ subjectId });
  const totalAttendanceMarked = attendanceRecords.length;
  const averageAttendance = totalAttendanceMarked > 0
    ? (attendanceRecords.filter(a => a.isPresent).length / totalAttendanceMarked) * 100
    : 0;
  return {
    subject: {
      name: subject.name,
      code: subject.code,
      credits: subject.credits
    },
    totalStudents,
    totalClasses,
    averageAttendance: averageAttendance.toFixed(2)
  };
}

async function getTeacherStatistics(teacherId, startDate, endDate) {
  const teacher = await User.findById(teacherId).select('name email department');
  if (!teacher) throw new Error('Teacher not found');
  const subjects = await Subject.find({ teacherId });
  const subjectIds = subjects.map(s => s._id);

  const dateQuery = {};
  if (startDate && endDate) {
    dateQuery.date = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  const totalClasses = await Class.countDocuments({
    teacherId,
    ...dateQuery
  });

  const attendanceStats = await Attendance.aggregate([
    {
      $match: {
        subjectId: { $in: subjectIds },
        ...dateQuery
      }
    },
    {
      $group: {
        _id: null,
        totalRecords: { $sum: 1 },
        totalPresent: { $sum: { $cond: ['$isPresent', 1, 0] } }
      }
    }
  ]);
  return {
    teacher: {
      name: teacher.name,
      email: teacher.email,
      department: teacher.department
    },
    totalSubjects: subjects.length,
    totalClasses,
    attendanceStats: attendanceStats[0] || { totalRecords: 0, totalPresent: 0 }
  };
}

async function getStudentStatistics(studentId) {
  const student = await User.findById(studentId)
    .select('name rollNumber email department year section');
  if (!student) throw new Error('Student not found');

  const subjects = await Subject.find({ students: studentId });
  const attendanceBySubject = await Promise.all(
    subjects.map(async subject => {
      // Populate is not needed here as we're using subject object
      const records = await Attendance.find({
        studentId,
        subjectId: subject._id
      });
      const totalClasses = records.length;
      const attendedClasses = records.filter(r => r.isPresent).length;
      const percentage = totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 0;
      return {
        subject: {
          name: subject.name,
          code: subject.code
        },
        totalClasses,
        attendedClasses,
        percentage: percentage.toFixed(2)
      };
    })
  );

  const totalAttendanceRecords = attendanceBySubject.reduce((sum, s) => sum + s.totalClasses, 0);
  const totalAttended = attendanceBySubject.reduce((sum, s) => sum + s.attendedClasses, 0);
  const overallPercentage = totalAttendanceRecords > 0
    ? (totalAttended / totalAttendanceRecords) * 100
    : 0;
  return {
    student: {
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email,
      department: student.department,
      year: student.year,
      section: student.section
    },
    totalSubjects: subjects.length,
    overallPercentage: overallPercentage.toFixed(2),
    subjectWise: attendanceBySubject
  };
}

/**
 * GET /announcements
 * Description: Fetch recent unread announcements for user (filters by dept/year).
 */
async function getAnnouncements(req, res) {
  try {
    const { department, year } = req.query;
    const query = {
      type: 'announcement',
      isRead: false
    };

    // Add filters based on user's profile if not provided
    const userId = req.user.userId;
    const user = await User.findById(userId);

    if (department || user?.department) {
      query.department = department || user?.department;
    }

    if (year || user?.year) {
      query.year = year || user?.year;
    }

    const announcements = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      announcements
    });
  } catch (error) {
    console.error('Get announcements error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching announcements',
      error: error.message
    });
  }
}

// Additional functions for route compatibility
const getProfile = async (req, res) => {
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
    res.status(500).json({
      success: false,
      message: 'Error fetching profile',
      error: error.message
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    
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
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const bcrypt = require('bcryptjs');
    const user = await User.findById(req.user.userId).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }
    
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error changing password',
      error: error.message
    });
  }
};

const uploadProfileImage = uploadFile; // Alias - can be extended for profile images

const getNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20);
    res.status(200).json({
      success: true,
      notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.userId;
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message
    });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user.userId;
    await Notification.updateMany(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    res.status(200).json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking notifications as read',
      error: error.message
    });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.userId;
    const notification = await Notification.findOneAndDelete({ _id: notificationId, userId });
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting notification',
      error: error.message
    });
  }
};

const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.userId;
    const count = await Notification.countDocuments({ userId, isRead: false });
    res.status(200).json({
      success: true,
      unreadCount: count
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching unread count',
      error: error.message
    });
  }
};

const getSubjects = getAllSubjects; // Alias

const getClasses = async (req, res) => {
  try {
    const classes = await Class.find()
      // .populate('subjectId', 'name code') // OLD
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name email')
      .sort({ date: 1 });
    res.status(200).json({
      success: true,
      classes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching classes',
      error: error.message
    });
  }
};

const getHolidays = async (req, res) => {
  try {
    // In a real app, this would fetch from a Holidays model
    res.status(200).json({
      success: true,
      holidays: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching holidays',
      error: error.message
    });
  }
};

const getCalendar = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);
    
    let events = [];
    
    if (user.role === 'student') {
      const subjects = await Subject.find({ students: userId });
      const subjectIds = subjects.map(s => s._id);
      const classes = await Class.find({ subjectId: { $in: subjectIds } })
        // .populate('subjectId', 'name code') // OLD
        .populate('subject', 'subjectName');
      events = classes.map(c => ({
        title: c.subject ? c.subject.subjectName : '',
        date: c.date,
        startTime: c.startTime,
        endTime: c.endTime
      }));
    } else if (user.role === 'teacher') {
      const classes = await Class.find({ teacherId: userId })
        // .populate('subjectId', 'name code') // OLD
        .populate('subject', 'subjectName');
      events = classes.map(c => ({
        title: c.subject ? c.subject.subjectName : '',
        date: c.date,
        startTime: c.startTime,
        endTime: c.endTime
      }));
    }
    
    res.status(200).json({
      success: true,
      calendar: {
        events
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching calendar',
      error: error.message
    });
  }
};

const getTimetable = getSchedule; // Alias

const getSemesters = async (req, res) => {
  try {
    const semesters = await User.distinct('semester', {
      role: 'student',
      semester: { $exists: true, $ne: null }
    });
    res.status(200).json({
      success: true,
      semesters: semesters.sort()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching semesters',
      error: error.message
    });
  }
};

const getAcademicYears = async (req, res) => {
  try {
    // In a real app, this would fetch from a config or AcademicYear model
    const currentYear = new Date().getFullYear();
    const academicYears = [
      `${currentYear - 1}-${currentYear}`,
      `${currentYear}-${currentYear + 1}`,
      `${currentYear + 1}-${currentYear + 2}`
    ];
    res.status(200).json({
      success: true,
      academicYears
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching academic years',
      error: error.message
    });
  }
};

// Export all handlers for router mapping
module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
  uploadFile,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getUnreadCount,
  getSubjects,
  getAllSubjects,
  getClasses,
  getHolidays,
  getAnnouncements,
  searchUsers,
  getCalendar,
  getTimetable,
  getSchedule,
  getDepartments,
  getSemesters,
  getAcademicYears,
  getYears,
  getSections,
  getUserProfile,
  getStatistics
};