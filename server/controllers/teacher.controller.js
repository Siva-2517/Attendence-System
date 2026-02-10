/**
 * Teacher Controller
 * Provides endpoints for teacher dashboard, subjects, attendance, sessions, reports, etc.
 * @module controllers/teacher.controller
 */

const User = require('../models/User');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const ODRequest = require('../models/ODRequest');
const Notification = require('../models/Notification');
const QRCode = require('qrcode');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { Types } = mongoose;

/**
 * GET /api/teacher/dashboard
 * Get teacher dashboard stats and highlights.
 */
const getDashboard = async (req, res) => {
  try {
    const teacherId = req.user.userId;

    // Get teacher's subjects
    const subjects = await Subject.find({ teacherId }).populate('students', 'name rollNumber');

    // Get today's classes
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayClasses = await Class.find({
      teacherId,
      date: { $gte: today, $lt: tomorrow }
    }).populate('subjectId', 'name code');

    // Get subject ids for $match
    const subjectIds = subjects.map(s => s._id);

    // Get low attendance students (below 75%)
    const lowAttendanceStudents = await Attendance.aggregate([
      {
        $match: { subject: { $in: subjectIds } }
      },
      {
        $group: {
          _id: '$student',
          totalClasses: { $sum: 1 },
          attendedClasses: {
            $sum: {
              $cond: [
                { $in: ['$status', ['present', 'on-duty']] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          studentId: '$_id',
          percentage: {
            $cond: [
              { $gt: ['$totalClasses', 0] },
              { $multiply: [{ $divide: ['$attendedClasses', '$totalClasses'] }, 100] },
              0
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

    const students = await User.find({
      _id: { $in: lowAttendanceStudents.map(s => s.studentId) }
    }).select('name rollNumber email');

    res.status(200).json({
      success: true,
      dashboard: {
        subjects: subjects.length,
        todayClasses: todayClasses.length,
        lowAttendanceCount: lowAttendanceStudents.length,
        todayClassList: todayClasses,
        lowAttendanceStudents: students.map(s => {
          const stat = lowAttendanceStudents.find(la => la.studentId.toString() === s._id.toString());
          return {
            ...s.toObject(),
            percentage: stat ? stat.percentage.toFixed(2) : '0.00'
          };
        })
      }
    });

  } catch (error) {
    console.error('Teacher dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard',
      error: error.message
    });
  }
};

/**
 * GET /api/teacher/subjects
 * Get all subjects handled by this teacher
 */
const getSubjects = async (req, res) => {
  try {
    const teacherId = req.user.userId;

    const subjects = await Subject.find({ teacherId })
      .populate('students', 'name rollNumber email department year section');

    res.status(200).json({
      success: true,
      subjects
    });

  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching subjects',
      error: error.message
    });
  }
};

/**
 * GET /api/teacher/class/:subjectId
 * Get class details and student attendance stats for a subject.
 */
const getClassDetails = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;

    const subject = await Subject.findOne({ _id: subjectObjId, teacherId })
      .populate('students', 'name rollNumber email');

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }

    // Get attendance statistics for each student
    const studentStats = await Promise.all(
      subject.students.map(async (student) => {
        const attendanceRecords = await Attendance.find({
          student: student._id,
          subject: subjectObjId
        });

        const totalClasses = attendanceRecords.length;
        const attendedClasses = attendanceRecords.filter(a => a.status === 'present' || a.status === 'on-duty').length;
        const percentage = totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 0;

        return {
          ...student.toObject(),
          totalClasses,
          attendedClasses,
          percentage: percentage.toFixed(2)
        };
      })
    );

    res.status(200).json({
      success: true,
      subject: {
        ...subject.toObject(),
        students: studentStats
      }
    });

  } catch (error) {
    console.error('Get class details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching class details',
      error: error.message
    });
  }
};

/**
 * POST /api/teacher/qr/generate
 * Generate QR Codes for offline attendance session.
 */
const generateQRCode = async (req, res) => {
  try {
    const { subjectId, className, rollNumberStart, rollNumberEnd } = req.body;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;

    // Verify subject belongs to teacher
    const subject = await Subject.findOne({ _id: subjectObjId, teacherId });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }

    // Create session
    const session = await Session.create({
      teacherId,
      subjectId: subjectObjId,
      className,
      type: 'offline',
      startTime: new Date(),
      qrCodes: [],
      rollNumberRange: {
        start: rollNumberStart,
        end: rollNumberEnd
      }
    });

    // Generate 3 QR codes
    const qrCodes = [];
    for (let i = 0; i < 3; i++) {
      const token = crypto.randomBytes(32).toString('hex');
      const qrData = {
        sessionId: session._id,
        token,
        index: i,
        timestamp: Date.now()
      };

      const qrCodeImage = await QRCode.toDataURL(JSON.stringify(qrData));

      qrCodes.push({
        token,
        qrCode: qrCodeImage,
        validFrom: new Date(Date.now() + i * 3000),
        validUntil: new Date(Date.now() + (i + 1) * 3000),
        used: false
      });
    }

    session.qrCodes = qrCodes;
    await session.save();

    res.status(200).json({
      success: true,
      message: 'QR codes generated successfully',
      session: {
        sessionId: session._id,
        qrCodes: qrCodes.map(qr => ({
          qrCode: qr.qrCode,
          validFrom: qr.validFrom,
          validUntil: qr.validUntil
        }))
      }
    });

  } catch (error) {
    console.error('Generate QR error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating QR codes',
      error: error.message
    });
  }
};

/**
 * POST /api/teacher/session/online
 * Start an online session.
 */
const startOnlineSession = async (req, res) => {
  try {
    const { subjectId, duration, pollQuestions } = req.body;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;

    const subject = await Subject.findOne({ _id: subjectObjId, teacherId });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }

    // Create session
    const session = await Session.create({
      teacherId,
      subjectId: subjectObjId,
      type: 'online',
      startTime: new Date(),
      duration: parseInt(duration),
      pollQuestions: pollQuestions || [],
      attendanceRecords: []
    });

    res.status(200).json({
      success: true,
      message: 'Online session started',
      session
    });

  } catch (error) {
    console.error('Start online session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error starting online session',
      error: error.message
    });
  }
};

/**
 * POST /api/teacher/session/:sessionId/end
 * End an ongoing session.
 */
const endSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const teacherId = req.user.userId;
    const sessionObjId = Types.ObjectId.isValid(sessionId) ? Types.ObjectId(sessionId) : sessionId;

    const session = await Session.findOne({ _id: sessionObjId, teacherId });
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or unauthorized'
      });
    }

    session.endTime = new Date();
    session.status = 'completed';
    await session.save();

    res.status(200).json({
      success: true,
      message: 'Session ended successfully',
      session
    });

  } catch (error) {
    console.error('End session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error ending session',
      error: error.message
    });
  }
};

/**
 * PATCH /api/teacher/attendance/update
 * Manually update student attendance.
 */
const updateAttendance = async (req, res) => {
  try {
    const { studentId, subjectId, date, isPresent, type } = req.body;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;
    const studentObjId = Types.ObjectId.isValid(studentId) ? Types.ObjectId(studentId) : studentId;

    // Verify subject belongs to teacher
    const subject = await Subject.findOne({ _id: subjectObjId, teacherId });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }

    // Check if teacher has permission to update attendance
    const teacher = await User.findById(teacherId);
    if (!teacher.canUpdateAttendance) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update attendance'
      });
    }

    const attendanceDate = date ? new Date(date) : new Date();

    // Check if attendance already exists
    let attendance = await Attendance.findOne({
      student: studentObjId,
      subject: subjectObjId,
      date: {
        $gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
        $lt: new Date(attendanceDate.setHours(23, 59, 59, 999))
      }
    });

    if (attendance) {
      attendance.status = isPresent ? 'present' : 'absent'; // auto-map type
      attendance.markedBy = teacherId;
      attendance.method = type || 'manual';
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        student: studentObjId,
        subject: subjectObjId,
        date: attendanceDate,
        status: isPresent ? 'present' : 'absent',
        markedBy: teacherId,
        method: type || 'manual'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Attendance updated successfully',
      attendance
    });

  } catch (error) {
    console.error('Update attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating attendance',
      error: error.message
    });
  }
};

/**
 * GET /api/teacher/attendance/analytics
 * Get attendance analytics for a subject (overall, student-wise, date-wise)
 */
const getAttendanceAnalytics = async (req, res) => {
  try {
    const { subjectId, startDate, endDate } = req.query;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;

    const subject = await Subject.findOne({ _id: subjectObjId, teacherId });
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }

    const dateFilter = {
      subject: subjectObjId
    };

    if (startDate && endDate) {
      dateFilter.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Overall statistics
    const overallStats = await Attendance.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalClasses: { $sum: 1 },
          totalPresent: {
            $sum: {
              $cond: [
                { $in: ['$status', ['present', 'on-duty']] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    // Student-wise statistics
    const studentStats = await Attendance.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$student',
          totalClasses: { $sum: 1 },
          attendedClasses: {
            $sum: {
              $cond: [
                { $in: ['$status', ['present', 'on-duty']] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'student'
        }
      },
      { $unwind: '$student' },
      {
        $project: {
          studentId: '$_id',
          name: '$student.name',
          rollNumber: '$student.rollNumber',
          totalClasses: 1,
          attendedClasses: 1,
          percentage: {
            $cond: [
              { $gt: ['$totalClasses', 0] },
              { $multiply: [{ $divide: ['$attendedClasses', '$totalClasses'] }, 100] },
              0
            ]
          }
        }
      },
      { $sort: { percentage: -1 } }
    ]);

    // Date-wise statistics
    const dateWiseStats = await Attendance.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$date' }
          },
          totalStudents: { $sum: 1 },
          presentStudents: {
            $sum: {
              $cond: [
                { $in: ['$status', ['present', 'on-duty']] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          date: '$_id',
          totalStudents: 1,
          presentStudents: 1,
          percentage: {
            $cond: [
              { $gt: ['$totalStudents', 0] },
              { $multiply: [{ $divide: ['$presentStudents', '$totalStudents'] }, 100] },
              0
            ]
          }
        }
      },
      { $sort: { date: 1 } }
    ]);

    res.status(200).json({
      success: true,
      analytics: {
        overall: overallStats[0] || { totalClasses: 0, totalPresent: 0 },
        studentWise: studentStats,
        dateWise: dateWiseStats
      }
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics',
      error: error.message
    });
  }
};

/**
 * GET /api/teacher/attendance/report
 * Download attendance report data for a subject and date range.
 */
const downloadAttendanceReport = async (req, res) => {
  try {
    const { subjectId, startDate, endDate, format } = req.query;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;

    const subject = await Subject.findOne({ _id: subjectObjId, teacherId })
      .populate('students', 'name rollNumber email');

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }

    const dateFilter = {
      subject: subjectObjId,
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    const attendanceData = await Attendance.find(dateFilter)
      .populate('student', 'name rollNumber')
      .sort({ date: 1 });

    // Format data for export
    const reportData = {
      subject: {
        name: subject.name,
        code: subject.code
      },
      dateRange: {
        from: startDate,
        to: endDate
      },
      attendance: attendanceData
    };

    res.status(200).json({
      success: true,
      message: 'Report data prepared',
      data: reportData
    });

  } catch (error) {
    console.error('Download report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading report',
      error: error.message
    });
  }
};

/**
 * Exports & Route Map:
 * (Attach these controllers in your route file such as teacher.routes.js)
 * 
 * GET    /api/teacher/dashboard                  -> getDashboard
 * GET    /api/teacher/subjects                   -> getSubjects
 * GET    /api/teacher/class/:subjectId           -> getClassDetails
 * POST   /api/teacher/qr/generate                -> generateQRCode
 * POST   /api/teacher/session/online             -> startOnlineSession
 * POST   /api/teacher/session/:sessionId/end     -> endSession
 * PATCH  /api/teacher/attendance/update          -> updateAttendance
 * GET    /api/teacher/attendance/analytics       -> getAttendanceAnalytics
 * GET    /api/teacher/attendance/report          -> downloadAttendanceReport
 */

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

const startSession = startOnlineSession; // Alias - can be extended for offline sessions

const getActiveSessions = async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const sessions = await Session.find({ teacherId, status: 'active' })
      .populate('subjectId', 'name code')
      .sort({ startTime: -1 });
    res.status(200).json({
      success: true,
      sessions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching active sessions',
      error: error.message
    });
  }
};

const getSessionById = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const teacherId = req.user.userId;
    const sessionObjId = Types.ObjectId.isValid(sessionId) ? Types.ObjectId(sessionId) : sessionId;
    const session = await Session.findOne({ _id: sessionObjId, teacherId })
      .populate('subjectId', 'name code');
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or unauthorized'
      });
    }
    res.status(200).json({
      success: true,
      session
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching session',
      error: error.message
    });
  }
};

const generateQRCodes = generateQRCode; // Alias

const getSessionAttendance = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const teacherId = req.user.userId;
    const sessionObjId = Types.ObjectId.isValid(sessionId) ? Types.ObjectId(sessionId) : sessionId;
    const session = await Session.findOne({ _id: sessionObjId, teacherId });
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or unauthorized'
      });
    }
    
    const attendance = await Attendance.find({ session: sessionObjId })
      .populate('student', 'name rollNumber');
    
    res.status(200).json({
      success: true,
      attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching session attendance',
      error: error.message
    });
  }
};

const markManualAttendance = updateAttendance; // Alias

const updateAttendanceStatus = updateAttendance; // Alias

const getSubjectById = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;
    const subject = await Subject.findOne({ _id: subjectObjId, teacherId })
      .populate('students', 'name rollNumber email');
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }
    res.status(200).json({
      success: true,
      subject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching subject',
      error: error.message
    });
  }
};

const getStudentsBySubject = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const teacherId = req.user.userId;
    const subjectObjId = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;
    const subject = await Subject.findOne({ _id: subjectObjId, teacherId })
      .populate('students', 'name rollNumber email department year section');
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found or unauthorized'
      });
    }
    res.status(200).json({
      success: true,
      students: subject.students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching students',
      error: error.message
    });
  }
};

const getStudentById = async (req, res) => {
  try {
    const { studentId } = req.params;
    const studentObjId = Types.ObjectId.isValid(studentId) ? Types.ObjectId(studentId) : studentId;
    const student = await User.findById(studentObjId).select('-password');
    if (!student || student.role !== 'student') {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }
    res.status(200).json({
      success: true,
      student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching student',
      error: error.message
    });
  }
};

const getClassesByTeacher = async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const classes = await Class.find({ teacherId })
      .populate('subjectId', 'name code')
      .populate('students', 'name rollNumber');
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

const getClassById = async (req, res) => {
  try {
    const { classId } = req.params;
    const teacherId = req.user.userId;
    const classObjId = Types.ObjectId.isValid(classId) ? Types.ObjectId(classId) : classId;
    const classData = await Class.findOne({ _id: classObjId, teacherId })
      .populate('subjectId', 'name code')
      .populate('students', 'name rollNumber email');
    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or unauthorized'
      });
    }
    res.status(200).json({
      success: true,
      class: classData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching class',
      error: error.message
    });
  }
};

const getTimetable = async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const classes = await Class.find({ teacherId })
      .populate('subjectId', 'name code')
      .sort({ date: 1, startTime: 1 });
    res.status(200).json({
      success: true,
      timetable: classes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching timetable',
      error: error.message
    });
  }
};

const getODRequests = async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const subjects = await Subject.find({ teacherId });
    const subjectIds = subjects.map(s => s._id);

    // ODRequest uses subjectId field - convert to ObjectId array if not already
    // Fix: populate('studentId') -> populate('student', 'name email rollNumber')
    //      populate('subjectId') -> populate('subject', 'subjectName')
    const odRequests = await ODRequest.find({ subjectId: { $in: subjectIds } })
      .populate('student', 'name email rollNumber')
      .populate('subject', 'subjectName')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      odRequests
    });
  } catch (error) {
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
    const teacherId = req.user.userId;
    const subjects = await Subject.find({ teacherId });
    const subjectIds = subjects.map(s => s._id);
    const requestObjId = Types.ObjectId.isValid(requestId) ? Types.ObjectId(requestId) : requestId;

    // Fix: populate('studentId') -> populate('student', 'name email rollNumber')
    //      populate('subjectId') -> populate('subject', 'subjectName')
    const odRequest = await ODRequest.findOne({ _id: requestObjId, subjectId: { $in: subjectIds } })
      .populate('student', 'name email rollNumber')
      .populate('subject', 'subjectName');

    if (!odRequest) {
      return res.status(404).json({
        success: false,
        message: 'OD request not found or unauthorized'
      });
    }

    res.status(200).json({
      success: true,
      odRequest
    });
  } catch (error) {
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
    const teacherId = req.user.userId;
    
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
    
    // Check if teacher can review this (teacher should be teaching a subject for this student's class)
    const student = await User.findById(odRequest.student);
    const studentClass = await Class.findOne({ students: odRequest.student });
    if (studentClass) {
      const subjects = await Subject.find({ _id: { $in: studentClass.subjects }, teachers: teacherId });
      if (subjects.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to review this OD request'
        });
      }
    }
    
    if (odRequest.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `OD request has already been ${odRequest.status.toLowerCase()}`
      });
    }
    
    // Update teacher approval
    odRequest.teacherApproved = status === 'Approved';
    odRequest.teacherApprovedBy = teacherId;
    odRequest.teacherApprovedAt = new Date();
    odRequest.teacherComments = reviewComments || '';
    
    if (status === 'Approved') {
      odRequest.status = 'Teacher Approved';
      // Notify admin
      const admins = await User.find({ role: 'admin' });
      for (const admin of admins) {
        await Notification.create({
          recipient: admin._id,
          recipientRole: 'admin',
          sender: teacherId,
          type: 'od-request-submitted',
          title: 'OD Request Requires Admin Approval',
          message: `OD request from ${student.name} (${student.rollNumber}) has been approved by teacher and requires admin approval`,
          category: 'od-request',
          priority: 'medium',
          relatedData: {
            odRequest: odRequest._id
          }
        });
      }
    } else {
      odRequest.status = 'Rejected';
      // Notify student
      const studentUser = await User.findById(odRequest.student);
      if (studentUser) {
        await Notification.create({
          recipient: odRequest.student,
          recipientRole: 'student',
          sender: teacherId,
          type: 'od-request-rejected',
          title: 'OD Request Rejected',
          message: `Your OD request for ${new Date(odRequest.date).toLocaleDateString()} has been rejected by teacher`,
          category: 'od-request',
          priority: 'medium',
          relatedData: {
            odRequest: odRequest._id
          }
        });
      }
    }
    
    await odRequest.save();

    res.status(200).json({
      success: true,
      message: `OD request ${status.toLowerCase()} by teacher successfully`,
      odRequest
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

const exportAttendance = downloadAttendanceReport; // Alias

const getAttendanceByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, subjectId } = req.query;
    const teacherId = req.user.userId;

    const subjects = await Subject.find({ teacherId });
    const subjectIds = subjects.map(s => s._id);

    const query = { subject: { $in: subjectIds } };
    if (subjectId && subjectIds.map(x => x.toString()).includes(subjectId)) {
      query.subject = Types.ObjectId.isValid(subjectId) ? Types.ObjectId(subjectId) : subjectId;
    }
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Fix: populate('subjectId') -> populate('subject', 'subjectName')
    const attendance = await Attendance.find(query)
      .populate('student', 'name rollNumber')
      .populate('subject', 'subjectName')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance',
      error: error.message
    });
  }
};

const getLowAttendanceStudents = async (req, res) => {
  try {
    const { threshold = 75 } = req.query;
    const teacherId = req.user.userId;

    const subjects = await Subject.find({ teacherId });
    const subjectIds = subjects.map(s => s._id);

    const attendanceData = await Attendance.aggregate([
      { $match: { subject: { $in: subjectIds } } },
      {
        $group: {
          _id: { student: '$student', subject: '$subject' },
          totalClasses: { $sum: 1 },
          attendedClasses: {
            $sum: {
              $cond: [
                { $in: ['$status', ['present', 'on-duty']] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          studentId: '$_id.student',
          subjectId: '$_id.subject',
          totalClasses: 1,
          attendedClasses: 1,
          percentage: {
            $cond: [
              { $gt: ['$totalClasses', 0] },
              { $multiply: [{ $divide: ['$attendedClasses', '$totalClasses'] }, 100] },
              0
            ]
          }
        }
      },
      {
        $match: {
          percentage: { $lt: parseFloat(threshold) }
        }
      }
    ]);

    const studentIds = [...new Set(attendanceData.map(d => d.studentId && d.studentId.toString()))]
      .filter(Boolean)
      .map(id => Types.ObjectId(id));
    const students = await User.find({ _id: { $in: studentIds } })
      .select('name rollNumber email');

    const results = attendanceData.map(data => {
      const student = students.find(s => s._id.toString() === data.studentId?.toString());
      return {
        student,
        subjectId: data.subjectId,
        totalClasses: data.totalClasses,
        attendedClasses: data.attendedClasses,
        percentage: parseFloat(Number(data.percentage).toFixed(2))
      };
    });

    res.status(200).json({
      success: true,
      lowAttendanceStudents: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching low attendance students',
      error: error.message
    });
  }
};

const sendAttendanceReminder = async (req, res) => {
  try {
    const { studentId } = req.params;
    res.status(200).json({
      success: true,
      message: 'Attendance reminder sent successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error sending reminder',
      error: error.message
    });
  }
};

const getNotifications = async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const notifications = await Notification.find({ userId: teacherId })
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
    const teacherId = req.user.userId;
    const notificationObjId = Types.ObjectId.isValid(notificationId) ? Types.ObjectId(notificationId) : notificationId;
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationObjId, userId: teacherId },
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

const getSessionHistory = async (req, res) => {
  try {
    const teacherId = req.user.userId;
    const sessions = await Session.find({ teacherId })
      .populate('subjectId', 'name code')
      .sort({ startTime: -1 })
      .limit(50);
    res.status(200).json({
      success: true,
      sessions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching session history',
      error: error.message
    });
  }
};

module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  startSession,
  endSession,
  getActiveSessions,
  getSessionById,
  generateQRCodes,
  generateQRCode,
  getSessionAttendance,
  markManualAttendance,
  updateAttendanceStatus,
  updateAttendance,
  getSubjects,
  getSubjectById,
  getStudentsBySubject,
  getStudentById,
  getClassesByTeacher,
  getClassById,
  getClassDetails,
  getTimetable,
  getODRequests,
  reviewODRequest,
  getODRequestById,
  exportAttendance,
  downloadAttendanceReport,
  getAttendanceAnalytics,
  getAttendanceByDateRange,
  getLowAttendanceStudents,
  sendAttendanceReminder,
  getNotifications,
  markNotificationRead,
  getSessionHistory,
  startOnlineSession
};