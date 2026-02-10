const User = require('../models/User');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Session = require('../models/Session');

/**
 * Middleware to check allowed roles for the endpoint.
 * @param  {...string} allowedRoles
 */
function hasRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      const userRole = req.user.role;

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          userRole,
        });
      }

      return next();
    } catch (error) {
      console.error('Role check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error checking user role',
        error: error && error.message,
      });
    }
  };
}

async function isAdmin(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.',
      });
    }
    return next();
  } catch (error) {
    console.error('Admin check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking admin privileges',
      error: error && error.message,
    });
  }
}

async function isTeacher(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Teacher privileges required.',
      });
    }
    return next();
  } catch (error) {
    console.error('Teacher check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking teacher privileges',
      error: error && error.message,
    });
  }
}

async function isStudent(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Student privileges required.',
      });
    }
    return next();
  } catch (error) {
    console.error('Student check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking student privileges',
      error: error && error.message,
    });
  }
}

async function isAdminOrTeacher(req, res, next) {
  try {
    if (!req.user || !['admin', 'teacher'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin or Teacher privileges required.',
      });
    }
    return next();
  } catch (error) {
    console.error('Admin/Teacher check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking privileges',
      error: error && error.message,
    });
  }
}

async function canUpdateAttendance(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Only teachers can update attendance',
      });
    }

    const teacher = await User.findById(req.user.userId);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }
    if (!teacher.canUpdateAttendance) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update attendance. Please contact admin.',
      });
    }
    return next();
  } catch (error) {
    console.error('Attendance permission error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking attendance permission',
      error: error && error.message,
    });
  }
}

async function canAccessSubject(req, res, next) {
  try {
    const subjectId =
      req.params?.subjectId ||
      req.body?.subjectId;

    if (!subjectId) {
      return res.status(400).json({
        success: false,
        message: 'Subject ID required',
      });
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
      });
    }

    const userRole = req.user.role;
    const userId = req.user.userId;

    if (userRole === 'admin') {
      return next();
    }
    if (userRole === 'teacher') {
      if (subject.teacherId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this subject',
        });
      }
      return next();
    }
    if (userRole === 'student') {
      if (
        !Array.isArray(subject.students) ||
        !subject.students.some(studentId => studentId.toString() === userId)
      ) {
        return res.status(403).json({
          success: false,
          message: 'You are not enrolled in this subject',
        });
      }
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Access denied',
    });
  } catch (error) {
    console.error('Subject access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking subject access',
      error: error && error.message,
    });
  }
}

async function canAccessClass(req, res, next) {
  try {
    const classId =
      req.params?.classId ||
      req.body?.classId;

    if (!classId) {
      return res.status(400).json({
        success: false,
        message: 'Class ID required',
      });
    }

    const classData = await Class.findById(classId).populate('subjectId');
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
      });
    }

    const userRole = req.user.role;
    const userId = req.user.userId;

    if (userRole === 'admin') {
      return next();
    }
    if (userRole === 'teacher') {
      if (classData.teacherId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this class',
        });
      }
      return next();
    }
    if (userRole === 'student') {
      const subject = classData.subjectId;
      if (
        !subject ||
        !Array.isArray(subject.students) ||
        !subject.students.some(studentId => studentId.toString() === userId)
      ) {
        return res.status(403).json({
          success: false,
          message: 'You are not enrolled in this class',
        });
      }
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Access denied',
    });
  } catch (error) {
    console.error('Class access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking class access',
      error: error && error.message,
    });
  }
}

async function canManageSession(req, res, next) {
  try {
    const sessionId =
      req.params?.sessionId ||
      req.body?.sessionId;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID required',
      });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    const userRole = req.user.role;
    const userId = req.user.userId;

    if (userRole === 'admin') {
      return next();
    }
    if (userRole === 'teacher') {
      if (session.teacherId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this session',
        });
      }
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Only teachers can manage sessions',
    });
  } catch (error) {
    console.error('Session management check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking session access',
      error: error && error.message,
    });
  }
}

async function checkDepartmentAccess(req, res, next) {
  try {
    const department =
      req.params?.department ||
      req.query?.department ||
      req.body?.department;

    if (!department) {
      return next();
    }

    const userRole = req.user.role;

    if (userRole === 'admin') {
      return next();
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    if (user.department !== department) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this department',
      });
    }
    return next();
  } catch (error) {
    console.error('Department access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking department access',
      error: error && error.message,
    });
  }
}

async function canViewStudentData(req, res, next) {
  try {
    const studentId =
      req.params?.studentId ||
      req.body?.studentId;

    const requestingUserId = req.user.userId;
    const requestingUserRole = req.user.role;

    if (requestingUserRole === 'admin') {
      return next();
    }

    if (requestingUserRole === 'student') {
      if (studentId !== requestingUserId) {
        return res.status(403).json({
          success: false,
          message: 'You can only view your own data',
        });
      }
      return next();
    }

    if (requestingUserRole === 'teacher') {
      const subjects = await Subject.find({ teacherId: requestingUserId });
      const hasAccess = subjects.some(subject =>
        Array.isArray(subject.students) &&
        subject.students.some(id => id.toString() === studentId)
      );
      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this student's data",
        });
      }
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'Access denied',
    });
  } catch (error) {
    console.error('Student data access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error checking access to student data',
      error: error && error.message,
    });
  }
}

module.exports = {
  hasRole,
  isAdmin,
  isTeacher,
  isStudent,
  isAdminOrTeacher,
  canUpdateAttendance,
  canAccessSubject,
  canAccessClass,
  canManageSession,
  checkDepartmentAccess,
  canViewStudentData,
};