/**
 * admin.controller.js
 * Controller for admin management endpoints.
 */

const User = require('../models/User');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const ODRequest = require('../models/ODRequest');
const Notification = require('../models/Notification');
const bcrypt = require('bcryptjs');

/**
 * @route   GET /api/admin/dashboard-stats
 * @desc    Get Dashboard Statistics
 */
const getDashboardStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
    const totalTeachers = await User.countDocuments({ role: 'teacher', isActive: true });
    const totalSubjects = await Subject.countDocuments();
    const totalClasses = await Class.countDocuments();

    // Get low attendance students (below 75%)
    const lowAttendanceStudents = await Attendance.aggregate([
      {
        $group: {
          _id: '$student',
          totalClasses: { $sum: 1 },
          attendedClasses: {
            $sum: { $cond: ['$isPresent', 1, 0] }
          }
        }
      },
      {
        $project: {
          student: '$_id',
          percentage: {
            $multiply: [
              { $divide: ['$attendedClasses', '$totalClasses'] },
              100
            ]
          }
        }
      },
      {
        $match: {
          percentage: { $lt: 75 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalStudents,
          totalTeachers,
          totalSubjects,
          totalClasses,
          lowAttendanceCount: lowAttendanceStudents.length
        }
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard statistics',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/admin/users
 * @desc    Get All Users with Filters
 */
const getAllUsers = async (req, res) => {
  try {
    const { role, department, year, section, search, page = 1, limit = 10 } = req.query;

    const query = {};
    if (role) query.role = role;
    if (department) query.department = department;
    if (year) query.year = parseInt(year);
    if (section) query.section = section;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/admin/users
 * @desc    Create User (Student/Teacher)
 */
const createUser = async (req, res) => {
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

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Validate email domain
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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email,
      password: hashedPassword,
      role,
      phone
    };

    if (role === 'student') {
      userData.rollNumber = rollNumber;
      userData.department = department;
      userData.year = year;
      userData.section = section;
    } else if (role === 'teacher') {
      userData.employeeId = employeeId;
      userData.department = department;
    }

    const user = await User.create(userData);

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      data: {
        message: 'User created successfully',
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating user',
      error: error.message
    });
  }
};

/**
 * @route   PUT /api/admin/users/:userId
 * @desc    Update User
 */
const updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;

    // Remove sensitive fields
    delete updateData.password;
    delete updateData.role;

    const user = await User.findByIdAndUpdate(
      userId,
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
      data: {
        message: 'User updated successfully',
        user
      }
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/admin/users/:userId
 * @desc    Delete User (Soft delete - deactivate)
 */
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByIdAndUpdate(
      userId,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'User deactivated successfully',
        user
      }
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
};

/**
 * @route   PATCH /api/admin/users/:userId/activate
 * @desc    Activate User
 */
const activateUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByIdAndUpdate(
      userId,
      { isActive: true },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'User activated successfully',
        user
      }
    });

  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error activating user',
      error: error.message
    });
  }
};

/**
 * @route   PATCH /api/admin/users/:userId/reset-password
 * @desc    Reset User Password
 */
const resetUserPassword = async (req, res) => {
  try {
    const { userId } = req.params;
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password is required'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = await User.findByIdAndUpdate(
      userId,
      { password: hashedPassword },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'Password reset successfully'
      }
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting password',
      error: error.message
    });
  }
};

/**
 * @route   PATCH /api/admin/users/:userId/permissions
 * @desc    Manage Permissions (who can update student details)
 */
const updatePermissions = async (req, res) => {
  try {
    const { userId } = req.params;
    const { canUpdateAttendance } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.role !== 'teacher') {
      return res.status(400).json({
        success: false,
        message: 'Permissions can only be set for teachers'
      });
    }

    user.canUpdateAttendance = canUpdateAttendance;
    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      data: {
        message: 'Permissions updated successfully',
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Update permissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating permissions',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/admin/users/bulk-upload
 * @desc    Bulk Upload Users (CSV/Excel)
 */
const bulkUploadUsers = async (req, res) => {
  try {
    const { users } = req.body; // Array of user objects

    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Users array is required'
      });
    }

    const createdUsers = [];
    const errors = [];

    for (let i = 0; i < users.length; i++) {
      try {
        const userData = users[i];

        // Check if user exists
        const existingUser = await User.findOne({ email: userData.email });
        if (existingUser) {
          errors.push({
            row: i + 1,
            email: userData.email,
            error: 'User already exists'
          });
          continue;
        }

        // Hash password
        userData.password = await bcrypt.hash(userData.password, 10);

        const user = await User.create(userData);
        createdUsers.push(user);

      } catch (error) {
        errors.push({
          row: i + 1,
          error: error.message
        });
      }
    }

    res.status(200).json({
      success: true,
      data: {
        message: 'Bulk upload completed',
        created: createdUsers.length,
        errors: errors.length,
        errorDetails: errors
      }
    });

  } catch (error) {
    console.error('Bulk upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during bulk upload',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/admin/reports
 * @desc    Get System Reports
 */
const getSystemReports = async (req, res) => {
  try {
    const { startDate, endDate, department, year } = req.query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    // Overall attendance statistics
    const attendanceStats = await Attendance.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: { date: dateFilter } }] : []),
      {
        $group: {
          _id: null,
          totalClasses: { $sum: 1 },
          totalPresent: { $sum: { $cond: ['$isPresent', 1, 0] } }
        }
      },
      {
        $project: {
          totalClasses: 1,
          totalPresent: 1,
          overallPercentage: {
            $cond: [
              { $eq: ['$totalClasses', 0] },
              0,
              { $multiply: [{ $divide: ['$totalPresent', '$totalClasses'] }, 100] }
            ]
          }
        }
      }
    ]);

    const studentFilter = { role: 'student', isActive: true };
    if (department) studentFilter.department = department;
    if (year) studentFilter.year = parseInt(year);

    // Department-wise statistics
    const departmentStats = await User.aggregate([
      { $match: studentFilter },
      { $group: { _id: '$department', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        report: {
          attendanceStats: attendanceStats[0] || {},
          departmentStats
        }
      }
    });

  } catch (error) {
    console.error('System reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating system reports',
      error: error.message
    });
  }
};

// Placeholder functions for routes that need implementation
const getDashboard = getDashboardStats;
const getStats = getDashboardStats;
const getSystemHealth = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        health: {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime()
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking system health',
      error: error.message
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message
    });
  }
};

const getUsers = getAllUsers;
const toggleUserStatus = activateUser; // Alias - activateUser handles both activate/deactivate

// Subject Management - Placeholder functions
const getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find().populate('teacherId', 'name email');
    res.status(200).json({
      success: true,
      data: {
        subjects
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching subjects',
      error: error.message
    });
  }
};

const getSubjectById = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const subject = await Subject.findById(subjectId).populate('teacherId', 'name email');
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        subject
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching subject',
      error: error.message
    });
  }
};

const createSubject = async (req, res) => {
  try {
    const subject = await Subject.create(req.body);
    res.status(201).json({
      success: true,
      data: {
        message: 'Subject created successfully',
        subject
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating subject',
      error: error.message
    });
  }
};

const updateSubject = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const subject = await Subject.findByIdAndUpdate(subjectId, req.body, { new: true, runValidators: true });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Subject updated successfully',
        subject
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating subject',
      error: error.message
    });
  }
};

const deleteSubject = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const subject = await Subject.findByIdAndDelete(subjectId);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Subject deleted successfully'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting subject',
      error: error.message
    });
  }
};

const assignTeacherToSubject = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const { teacherId } = req.body;
    const subject = await Subject.findByIdAndUpdate(subjectId, { teacherId }, { new: true });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Teacher assigned successfully',
        subject
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error assigning teacher',
      error: error.message
    });
  }
};

const removeTeacherFromSubject = async (req, res) => {
  try {
    const { subjectId, teacherId } = req.params;
    const subject = await Subject.findByIdAndUpdate(subjectId, { $unset: { teacherId: 1 } }, { new: true });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Teacher removed successfully',
        subject
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing teacher',
      error: error.message
    });
  }
};

// Class Management - Placeholder functions
const getClasses = async (req, res) => {
  try {
    const classes = await Class.find()
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name email');
    res.status(200).json({
      success: true,
      data: {
        classes
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching classes',
      error: error.message
    });
  }
};

const getClassById = async (req, res) => {
  try {
    const { classId } = req.params;
    const classData = await Class.findById(classId)
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name email')
      .populate('students', 'name email rollNumber');
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching class',
      error: error.message
    });
  }
};

const createClass = async (req, res) => {
  try {
    const classData = await Class.create(req.body);
    res.status(201).json({
      success: true,
      data: {
        message: 'Class created successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating class',
      error: error.message
    });
  }
};

const updateClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const classData = await Class.findByIdAndUpdate(classId, req.body, { new: true, runValidators: true });
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Class updated successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating class',
      error: error.message
    });
  }
};

const deleteClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const classData = await Class.findByIdAndDelete(classId);
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Class deleted successfully'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting class',
      error: error.message
    });
  }
};

const addStudentToClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const { studentId } = req.body;
    const classData = await Class.findByIdAndUpdate(classId, { $addToSet: { students: studentId } }, { new: true });
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Student added successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding student',
      error: error.message
    });
  }
};

const removeStudentFromClass = async (req, res) => {
  try {
    const { classId, studentId } = req.params;
    const classData = await Class.findByIdAndUpdate(classId, { $pull: { students: studentId } }, { new: true });
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Student removed successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing student',
      error: error.message
    });
  }
};

const addSubjectToClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const { subjectId } = req.body;
    const classData = await Class.findByIdAndUpdate(classId, { subject: subjectId }, { new: true });
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Subject added successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding subject',
      error: error.message
    });
  }
};

const removeSubjectFromClass = async (req, res) => {
  try {
    const { classId, subjectId } = req.params;
    const classData = await Class.findByIdAndUpdate(classId, { $unset: { subject: 1 } }, { new: true });
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Subject removed successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing subject',
      error: error.message
    });
  }
};

const assignClassTeacher = async (req, res) => {
  try {
    const { classId } = req.params;
    const { teacherId } = req.body;
    const classData = await Class.findByIdAndUpdate(classId, { teacherId }, { new: true });
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Class teacher assigned successfully',
        class: classData
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error assigning class teacher',
      error: error.message
    });
  }
};

// Session Management
const getAllSessions = async (req, res) => {
  try {
    const sessions = await Session.find()
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name email')
      .sort({ startTime: -1 });
    res.status(200).json({
      success: true,
      data: {
        sessions
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching sessions',
      error: error.message
    });
  }
};

const getSessionById = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await Session.findById(sessionId)
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name email');
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        session
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching session',
      error: error.message
    });
  }
};

const deleteSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await Session.findByIdAndDelete(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Session deleted successfully'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting session',
      error: error.message
    });
  }
};

// Attendance Management
const getAllAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find()
      .populate('student', 'name email rollNumber')
      .populate('subject', 'subjectName')
      .populate('class', 'className')
      .sort({ date: -1 });
    res.status(200).json({
      success: true,
      data: {
        attendance
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance',
      error: error.message
    });
  }
};

const getAttendanceById = async (req, res) => {
  try {
    const { attendanceId } = req.params;
    const attendance = await Attendance.findById(attendanceId)
      .populate('student', 'name email rollNumber')
      .populate('subject', 'subjectName')
      .populate('class', 'className');
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        attendance
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance',
      error: error.message
    });
  }
};

const updateAttendance = async (req, res) => {
  try {
    const { attendanceId } = req.params;
    const attendance = await Attendance.findByIdAndUpdate(attendanceId, req.body, { new: true, runValidators: true });
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Attendance updated successfully',
        attendance
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating attendance',
      error: error.message
    });
  }
};

const deleteAttendance = async (req, res) => {
  try {
    const { attendanceId } = req.params;
    const attendance = await Attendance.findByIdAndDelete(attendanceId);
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        message: 'Attendance deleted successfully'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting attendance',
      error: error.message
    });
  }
};

const getAttendanceReport = getSystemReports; // Alias
const exportAllAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find()
      .populate('student', 'name email rollNumber')
      .populate('subject', 'subjectName')
      .sort({ date: -1 });
    res.status(200).json({
      success: true,
      data: {
        message: 'Attendance export data',
        attendance,
        totalRecords: attendance.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error exporting attendance',
      error: error.message
    });
  }
};

// OD Request Management
const getAllODRequests = async (req, res) => {
  try {
    // Fetch all OD requests, especially those pending admin approval (Teacher Approved status)
    // Use setOptions to disable strictPopulate to avoid errors if old data has subject field
    const odRequests = await ODRequest.find()
      .setOptions({ strictPopulate: false })
      .populate('student', 'name email rollNumber department class section year')
      .populate('teacherApprovedBy', 'name email')
      .populate('adminApprovedBy', 'name email')
      .sort({ createdAt: -1 });
    
    // Convert to plain objects for JSON serialization
    const serializedRequests = odRequests.map(req => {
      const obj = req.toObject ? req.toObject() : req;
      return {
        _id: obj._id,
        student: obj.student || null,
        date: obj.date,
        reason: obj.reason,
        description: obj.description || '',
        documentUrl: obj.documentUrl || '',
        status: obj.status,
        teacherApproved: obj.teacherApproved || false,
        teacherApprovedBy: obj.teacherApprovedBy || null,
        teacherApprovedAt: obj.teacherApprovedAt || null,
        teacherComments: obj.teacherComments || '',
        adminApproved: obj.adminApproved || false,
        adminApprovedBy: obj.adminApprovedBy || null,
        adminApprovedAt: obj.adminApprovedAt || null,
        adminComments: obj.adminComments || '',
        reviewedBy: obj.reviewedBy || null,
        reviewedAt: obj.reviewedAt || null,
        reviewComments: obj.reviewComments || '',
        submittedAt: obj.submittedAt || obj.createdAt,
        createdAt: obj.createdAt,
        updatedAt: obj.updatedAt
      };
    });
    
    res.status(200).json({
      success: true,
      data: serializedRequests
    });
  } catch (error) {
    console.error('Error fetching OD requests:', error);
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      stack: error.stack
    });
    res.status(500).json({
      success: false,
      message: 'Error fetching OD requests',
      error: error.message
    });
  }
};

const getODRequestById = async (req, res) => {
  try {
    const { requestId } = req.params;
    const odRequest = await ODRequest.findById(requestId)
      .populate('student', 'name email rollNumber department class section year')
      .populate('teacherApprovedBy', 'name email')
      .populate('adminApprovedBy', 'name email');
    if (!odRequest) {
      return res.status(404).json({
        success: false,
        message: 'OD request not found'
      });
    }
    res.status(200).json({
      success: true,
      data: {
        data: odRequest
      }
    });
  } catch (error) {
    console.error('Error fetching OD request by ID:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching OD request',
      error: error.message
    });
  }
};

const reviewODRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status, reviewComments } = req.body;
    const adminId = req.user.userId;
    
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "Approved" or "Rejected"'
      });
    }
    
    const odRequest = await ODRequest.findById(requestId)
      .populate('student', 'name rollNumber');
    
    if (!odRequest) {
      return res.status(404).json({
        success: false,
        message: 'OD request not found'
      });
    }
    
    if (odRequest.status !== 'Teacher Approved') {
      return res.status(400).json({
        success: false,
        message: `OD request must be approved by teacher first. Current status: ${odRequest.status}`
      });
    }
    
    // Update admin approval
    odRequest.adminApproved = status === 'Approved';
    odRequest.adminApprovedBy = adminId;
    odRequest.adminApprovedAt = new Date();
    odRequest.adminComments = reviewComments || '';
    odRequest.status = status === 'Approved' ? 'Approved' : 'Rejected';
    odRequest.reviewedBy = adminId;
    odRequest.reviewedAt = new Date();
    odRequest.reviewComments = reviewComments || '';
    
    // Notify student
    const studentUser = await User.findById(odRequest.student);
    if (studentUser) {
      await Notification.create({
        recipient: odRequest.student,
        recipientRole: 'student',
        sender: adminId,
        type: status === 'Approved' ? 'od-request-approved' : 'od-request-rejected',
        title: `OD Request ${status}`,
        message: `Your OD request for ${new Date(odRequest.date).toLocaleDateString()} has been ${status.toLowerCase()} by admin`,
        category: 'od-request',
        priority: 'medium',
        relatedData: {
          odRequest: odRequest._id
        }
      });
    }
    
    await odRequest.save();

    res.status(200).json({
      success: true,
      data: {
        message: `OD request ${status.toLowerCase()} by admin successfully`,
        data: odRequest
      }
    });
  } catch (error) {
    console.error('Review OD request error:', error);
    res.status(500).json({
      success: false,
      message: 'Error reviewing OD request',
      error: error.message
    });
  }
};

const bulkApproveODRequests = async (req, res) => {
  try {
    const { requestIds } = req.body;
    const result = await ODRequest.updateMany(
      { _id: { $in: requestIds } },
      { status: 'approved', reviewedAt: new Date() }
    );
    res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error bulk approving OD requests',
      error: error.message
    });
  }
};

const bulkRejectODRequests = async (req, res) => {
  try {
    const { requestIds } = req.body;
    const result = await ODRequest.updateMany(
      { _id: { $in: requestIds } },
      { status: 'rejected', reviewedAt: new Date() }
    );
    res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error bulk rejecting OD requests',
      error: error.message
    });
  }
};

// Analytics - Placeholder functions
const getAnalytics = getDashboardStats; // Alias
const getAttendanceAnalytics = getSystemReports; // Alias
const getDepartmentAnalytics = async (req, res) => {
  try {
    const departmentStats = await User.aggregate([
      { $match: { role: 'student', isActive: true } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    res.status(200).json({
      success: true,
      data: {
        analytics: { departmentStats }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching department analytics',
      error: error.message
    });
  }
};

const getSubjectAnalytics = async (req, res) => {
  try {
    const subjectStats = await Attendance.aggregate([
      {
        $group: {
          _id: '$subject',
          totalClasses: { $sum: 1 },
          totalPresent: { $sum: { $cond: ['$isPresent', 1, 0] } }
        }
      },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id',
          foreignField: '_id',
          as: 'subject'
        }
      },
      { $unwind: '$subject' }
    ]);
    res.status(200).json({
      success: true,
      data: {
        analytics: { subjectStats }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching subject analytics',
      error: error.message
    });
  }
};

// Notifications
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 }).limit(50);
    res.status(200).json({
      success: true,
      data: {
        notifications
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message
    });
  }
};

const createNotification = async (req, res) => {
  try {
    const notification = await Notification.create(req.body);
    res.status(201).json({
      success: true,
      data: {
        message: 'Notification created successfully',
        notification
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating notification',
      error: error.message
    });
  }
};

const sendBulkNotification = async (req, res) => {
  try {
    const { userIds, title, message, type } = req.body;
    const notifications = await Promise.all(
      userIds.map(userId => Notification.create({ userId, title, message, type }))
    );
    res.status(201).json({
      success: true,
      data: {
        message: `${notifications.length} notifications sent`,
        notifications
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error sending bulk notifications',
      error: error.message
    });
  }
};

// Reports
const generateReport = getSystemReports; // Alias
const exportReport = exportAllAttendance; // Alias

// Settings - Placeholder functions
const getSettings = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        settings: {
          minAttendancePercentage: 75,
          qrCodeExpiry: 3,
          sessionDuration: 45
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching settings',
      error: error.message
    });
  }
};

const updateSettings = async (req, res) => {
  try {
    // In a real app, this would update a Settings model
    res.status(200).json({
      success: true,
      data: {
        message: 'Settings updated successfully',
        settings: req.body
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating settings',
      error: error.message
    });
  }
};

// Export controller methods for router mapping
module.exports = {
  // Dashboard & Stats
  getDashboard,
  getStats,
  getSystemHealth,
  getDashboardStats,
  
  // User Management
  getUsers,
  getUserById,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  activateUser,
  resetUserPassword,
  updatePermissions,
  bulkUploadUsers,
  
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
  getSystemReports,
  
  // Settings
  getSettings,
  updateSettings
};