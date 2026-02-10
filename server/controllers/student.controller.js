/**
 * Student Controller
 * Handles all student-related routes for dashboard, subjects, attendance, notifications, etc.
 */

const User = require('../models/User');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const ODRequest = require('../models/ODRequest');
const Notification = require('../models/Notification');
const Class = require('../models/Class');

/**
 * @route   GET /api/student/dashboard
 * @desc    Get Student Dashboard Data
 */
const getDashboard = async (req, res) => {
  try {
    const studentId = req.user.userId;
    
    // Get student's class
    const studentClass = await Class.findOne({ students: studentId, isActive: true })
      .populate('subjects', 'code name')
      .populate('classTeacher', 'name email');

    
    // Get all subjects for the student (from Subject model - subjects linked through class)
    const subjects = studentClass 
      ? await Subject.find({ classes: studentClass._id, isActive: true }).populate('teachers', 'name email')
      : [];
    
    // Get today's date and day name
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Get day name (Monday, Tuesday, etc.)
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayDayName = days[today.getDay()];
    
    // Get today's timetable from class
    let todayClasses = [];
    if (studentClass && studentClass.timetable) {
      const todayTimetable = studentClass.timetable.find(t => t.day === todayDayName);
      
      if (todayTimetable && todayTimetable.periods && todayTimetable.periods.length > 0) {
        // Get active sessions for today
        const subjectIds = todayTimetable.periods.map(p => p.subject.toString());
        const activeSessions = await Session.find({
          subject: { $in: subjectIds },
          status: 'active',
          date: { $gte: today, $lt: tomorrow }
        }).populate('subject', 'code name');
        
        // Get today's attendance records
        const todayAttendanceRecords = await Attendance.find({
          student: studentId,
          date: { $gte: today, $lt: tomorrow }
        }).populate('subject', 'code name');
        
        // Create a map of subjectId to attendance status
        const attendanceMap = {};
        todayAttendanceRecords.forEach(att => {
          if (att.subject && att.subject._id) {
            attendanceMap[att.subject._id.toString()] = {
              attended: att.status === 'present',
              sessionId: att.session
            };
          }
        });
        
        // Create a map of subjectId to active session
        const sessionMap = {};
        activeSessions.forEach(session => {
          if (session.subject && session.subject._id) {
            sessionMap[session.subject._id.toString()] = session;
          }
        });
        
        // Process each period in today's timetable
        todayClasses = await Promise.all(
          todayTimetable.periods.map(async (period) => {
            const subject = await Subject.findById(period.subject)
              .populate('teachers', 'name email');
            const teacher = await User.findById(period.teacher).select('name email');
            
            if (!subject) return null;
            
            // Determine class status
            const now = new Date();
            const startTime = period.startTime ? parseTime(period.startTime) : null;
            const endTime = period.endTime ? parseTime(period.endTime) : null;
            
            let status = 'scheduled';
            if (startTime && endTime) {
              const startDateTime = new Date(today);
              startDateTime.setHours(startTime.hours, startTime.minutes, 0, 0);
              const endDateTime = new Date(today);
              endDateTime.setHours(endTime.hours, endTime.minutes, 0, 0);
              
              if (now < startDateTime) {
                status = 'scheduled';
              } else if (now >= startDateTime && now <= endDateTime) {
                status = 'active';
              } else {
                status = 'completed';
              }
            }
            
            // Check for active session
            const activeSession = sessionMap[subject._id.toString()];
            if (activeSession) {
              status = 'active';
            }
            
            // Check attendance
            const attendance = attendanceMap[subject._id.toString()];
            const attended = attendance ? attendance.attended : false;
            
            // Format time string
            let timeString = '';
            if (period.startTime && period.endTime) {
              timeString = `${period.startTime} - ${period.endTime}`;
            } else if (period.startTime) {
              timeString = period.startTime;
            }
            
            return {
              _id: subject._id,
              code: subject.code,
              name: subject.name,
              teacher: teacher ? teacher.name : 'TBA',
              teacherId: period.teacher,
              period: period.period,
              time: timeString,
              startTime: period.startTime,
              endTime: period.endTime,
              room: period.room || 'TBA',
              status: status,
              attended: attended,
              sessionId: activeSession ? activeSession._id : (attendance ? attendance.sessionId : null),
              type: activeSession ? activeSession.type : 'offline'
            };
          })
        );
        
        // Filter out null values and sort by period
        todayClasses = todayClasses
          .filter(c => c !== null)
          .sort((a, b) => (a.period || 0) - (b.period || 0));
      }
    }

    // Attendance stats for all subjects (based on hours)
    const attendanceStats = await Promise.all(
      subjects.map(async (subject) => {
        const records = await Attendance.find({
          student: studentId,
          subject: subject._id
        }).populate('session', 'duration');
        
        // Calculate total hours and attended hours
        let totalHours = 0;
        let attendedHours = 0;
        
        for (const record of records) {
          // Get session duration in hours (default 1 hour if not available)
          const sessionDuration = record.session?.duration 
            ? record.session.duration / 60 // Convert minutes to hours
            : 1; // Default 1 hour per class
          
          totalHours += sessionDuration;
          
          if (record.status === 'present' || record.status === 'on-duty') {
            attendedHours += sessionDuration;
          }
        }
        
        const percentage = totalHours > 0 ? (attendedHours / totalHours) * 100 : 0;
        return {
          code: subject.code,
          name: subject.name,
          attendedClasses: records.filter(r => r.status === 'present' || r.status === 'on-duty').length,
          totalClasses: records.length,
          attendedHours: parseFloat(attendedHours.toFixed(2)),
          totalHours: parseFloat(totalHours.toFixed(2)),
          percentage: percentage.toFixed(2)
        };
      })
    );

    // Low attendance subjects
    const lowAttendanceSubjects = attendanceStats.filter(s => parseFloat(s.percentage) < 75);

    res.status(200).json({
      success: true,
      dashboard: {
        totalSubjects: subjects.length,
        todayClasses: todayClasses,
        todayClassesCount: todayClasses.length,
        todayAttended: todayClasses.filter(t => t.attended).length,
        lowAttendanceCount: lowAttendanceSubjects.length,
        subjects: attendanceStats,
        lowAttendanceSubjects: lowAttendanceSubjects
      }
    });
  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard',
      error: error.message
    });
  }
};

// Helper function to parse time string (e.g., "09:00" or "9:00 AM")
function parseTime(timeString) {
  if (!timeString) return null;
  
  // Handle 24-hour format (e.g., "09:00", "14:30")
  if (timeString.includes(':')) {
    const parts = timeString.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1] || '0', 10);
    if (!isNaN(hours) && !isNaN(minutes)) {
      return { hours, minutes };
    }
  }
  
  // Handle 12-hour format (e.g., "9:00 AM", "2:30 PM")
  const match = timeString.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const ampm = match[3].toUpperCase();
    
    if (ampm === 'PM' && hours !== 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    
    return { hours, minutes };
  }
  
  return null;
}

/**
 * @route   GET /api/student/subjects
 * @desc    Get all subjects for student
 */
const getSubjects = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const subjects = await Subject.find({ students: studentId })
      .populate('teacherId', 'name email department');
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
 * @route   GET /api/student/attendance/:subjectId
 * @desc    Get attendance details for a subject
 */
const getAttendanceDetails = async (req, res) => {
  try {
    const { subjectId } = req.params;
    const studentId = req.user.userId;
    const subject = await Subject.findById(subjectId).populate('teacherId', 'name email');
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    // Populate attendance records with correct path - if you want student/subject/class details
    const attendanceRecords = await Attendance.find({ studentId, subjectId }).sort({ date: -1 });
    const totalClasses = attendanceRecords.length;
    const attendedClasses = attendanceRecords.filter(r => r.isPresent).length;
    const percentage = totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 0;

    res.status(200).json({
      success: true,
      subject,
      attendance: {
        totalClasses,
        attendedClasses,
        percentage: percentage.toFixed(2),
        records: attendanceRecords
      }
    });
  } catch (error) {
    console.error('Get attendance details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance details',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/student/scan-qr
 * @desc    Scan QR Code for offline attendance
 */
const scanQRCode = async (req, res) => {
  try {
    // Support both formats: { sessionId, token, biometricVerified } and { studentId, qrCode, sessionId }
    const { sessionId, token, qrCode: qrCodeInput, biometricVerified } = req.body;
    const studentId = req.user.userId;
    // Use qrCodeInput as token if token is not provided (for frontend compatibility)
    const qrToken = token || qrCodeInput;
    // Biometric verification check (optional for now, can be enforced later)
    // if (!biometricVerified) {
    //   return res.status(403).json({
    //     success: false,
    //     message: 'Biometric verification required'
    //   });
    // }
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
    // Find QR code by code field
    const qrCode = session.qrCodes.find(qr => qr.code === qrToken);
    if (!qrCode) {
      return res.status(400).json({
        success: false,
        message: 'Invalid QR code'
      });
    }
    const now = new Date();
    // Check expiration if expiresAt exists
    if (qrCode.expiresAt && now > qrCode.expiresAt) {
      return res.status(400).json({
        success: false,
        message: 'QR code expired'
      });
    }
    // Check if already scanned by this student
    const alreadyScanned = qrCode.scannedBy && qrCode.scannedBy.some(
      scan => scan.student.toString() === studentId.toString()
    );
    if (alreadyScanned) {
      return res.status(400).json({
        success: false,
        message: 'QR code already scanned by you'
      });
    }
    const student = await User.findById(studentId);
    const rollNum = parseInt(student.rollNumber);

    if (session.rollNumberRange) {
      const { start, end } = session.rollNumberRange;
      if (rollNum < start || rollNum > end) {
        return res.status(403).json({
          success: false,
          message: 'Your roll number is not in the allowed range for this session'
        });
      }
    }

    // Mark as scanned by this student
    if (!qrCode.scannedBy) {
      qrCode.scannedBy = [];
    }
    qrCode.scannedBy.push({
      student: studentId,
      scannedAt: new Date()
    });
    await session.save();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    let attendance = await Attendance.findOne({
      student: studentId,
      subject: session.subject,
      session: session._id,
      date: { $gte: today, $lt: tomorrow }
    });

    if (attendance) {
      attendance.status = 'present';
      attendance.method = 'qr-code';
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        student: studentId,
        subject: session.subject,
        session: session._id,
        class: session.class,
        date: today,
        status: 'present',
        method: 'qr-code',
        markedAt: new Date()
      });
    }
    res.status(200).json({
      success: true,
      message: 'Attendance marked successfully',
      attendance
    });
  } catch (error) {
    console.error('Scan QR error:', error);
    res.status(500).json({
      success: false,
      message: 'Error scanning QR code',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/student/join-session
 * @desc    Join an online session
 */
const joinOnlineSession = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const studentId = req.user.userId;
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }
    if (session.type !== 'online') {
      return res.status(400).json({
        success: false,
        message: 'This is not an online session'
      });
    }
    if (session.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Session is not active'
      });
    }
    const existingRecord = session.attendanceRecords.find(
      r => r.studentId.toString() === studentId
    );
    if (existingRecord) {
      return res.status(200).json({
        success: true,
        message: 'Already joined session',
        session: {
          sessionId: session._id,
          pollQuestions: session.pollQuestions,
          duration: session.duration,
          joinTime: existingRecord.joinTime
        }
      });
    }
    session.attendanceRecords.push({
      studentId,
      joinTime: new Date(),
      pollAnswers: []
    });
    await session.save();
    res.status(200).json({
      success: true,
      message: 'Joined session successfully',
      session: {
        sessionId: session._id,
        pollQuestions: session.pollQuestions,
        duration: session.duration,
        joinTime: new Date()
      }
    });
  } catch (error) {
    console.error('Join session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error joining session',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/student/submit-poll
 * @desc    Submit poll answer during online session
 */
const submitPollAnswer = async (req, res) => {
  try {
    const { sessionId, questionId, answer } = req.body;
    const studentId = req.user.userId;
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }
    const studentRecord = session.attendanceRecords.find(
      r => r.studentId.toString() === studentId
    );
    if (!studentRecord) {
      return res.status(400).json({
        success: false,
        message: 'You have not joined this session'
      });
    }
    const question = session.pollQuestions.find(q => q._id.toString() === questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }
    const existingAnswer = studentRecord.pollAnswers.find(
      a => a.questionId.toString() === questionId
    );
    if (existingAnswer) {
      return res.status(400).json({
        success: false,
        message: 'Already answered this question'
      });
    }
    studentRecord.pollAnswers.push({
      questionId,
      answer,
      answeredAt: new Date(),
      isCorrect: answer === question.correctAnswer
    });
    await session.save();
    const correctAnswers = studentRecord.pollAnswers.filter(a => a.isCorrect).length;
    const joinDuration = (new Date() - studentRecord.joinTime) / 60000; // in minutes
    const requiredDuration = session.duration * 0.85;

    let attendanceMarked = false;

    if (correctAnswers >= 3 && joinDuration >= requiredDuration) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let attendance = await Attendance.findOne({
        studentId,
        subjectId: session.subjectId,
        date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) }
      });
      if (attendance) {
        attendance.isPresent = true;
        attendance.type = 'online';
        await attendance.save();
      } else {
        await Attendance.create({
          studentId,
          subjectId: session.subjectId,
          date: today,
          isPresent: true,
          type: 'online',
          sessionId: session._id
        });
      }
      attendanceMarked = true;
    }
    res.status(200).json({
      success: true,
      message: 'Answer submitted successfully',
      stats: {
        totalAnswered: studentRecord.pollAnswers.length,
        correctAnswers,
        duration: joinDuration.toFixed(2),
        requiredDuration,
        attendanceMarked
      }
    });
  } catch (error) {
    console.error('Submit poll answer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting answer',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/student/request-od
 * @desc    Submit OD request
 */
const requestOD = async (req, res) => {
  try {
    const { date, reason, description, documentUrl } = req.body;
    const studentId = req.user.userId;
    
    if (!date || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Date and reason are required'
      });
    }
    
    // Validate date is not in the past
    const odDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    odDate.setHours(0, 0, 0, 0);
    
    if (odDate < today) {
      return res.status(400).json({
        success: false,
        message: 'OD date cannot be in the past'
      });
    }
    
    const odRequest = await ODRequest.create({
      student: studentId,
      date: odDate,
      reason,
      description: description || '',
      documentUrl: documentUrl || '',
      status: 'Pending'
    });
    
    // Notify teachers (find teachers of subjects the student is enrolled in)
    // Wrap in try-catch so notification errors don't fail the OD request creation
    try {
      const student = await User.findById(studentId);
      if (student) {
        const studentClass = await Class.findOne({ students: studentId });
        if (studentClass && studentClass.subjects && studentClass.subjects.length > 0) {
          const subjects = await Subject.find({ _id: { $in: studentClass.subjects } });
          for (const subject of subjects) {
            if (subject.teachers && subject.teachers.length > 0) {
              for (const teacherId of subject.teachers) {
                try {
                  const teacher = await User.findById(teacherId);
                  if (teacher) {
                    await Notification.create({
                      recipient: teacherId,
                      recipientRole: 'teacher',
                      sender: studentId,
                      type: 'od-request-submitted',
                      title: 'New OD Request',
                      message: `${student.name} (${student.rollNumber}) has submitted an OD request for ${new Date(date).toLocaleDateString()}`,
                      category: 'od-request',
                      priority: 'medium',
                      relatedData: {
                        odRequest: odRequest._id
                      }
                    });
                  }
                } catch (notifError) {
                  // Log but don't fail the request
                  console.error('Error creating notification for teacher:', notifError);
                }
              }
            }
          }
        }
      }
    } catch (notifError) {
      // Log but don't fail the request
      console.error('Error creating notifications:', notifError);
    }
    
    res.status(201).json({
      success: true,
      message: 'OD request submitted successfully. Waiting for teacher approval.',
      odRequest
    });
  } catch (error) {
    console.error('Request OD error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting OD request',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/student/od-requests
 * @desc    Get all OD requests for student
 */
const getODRequests = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const odRequests = await ODRequest.find({ student: studentId })
      .populate('teacherApprovedBy', 'name email')
      .populate('adminApprovedBy', 'name email')
      .sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      odRequests
    });
  } catch (error) {
    console.error('Get OD requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching OD requests',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/student/active-sessions
 * @desc    Get all active sessions for student subjects
 */
const getActiveSessions = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const subjects = await Subject.find({ students: studentId });
    const subjectIds = subjects.map(s => s._id);
    const sessions = await Session.find({
      subjectId: { $in: subjectIds },
      status: 'active'
    })
      // Fix incorrect populate: 'subjectId' → 'subject'
      .populate('subject', 'subjectName')
      .populate('teacherId', 'name');
    res.status(200).json({
      success: true,
      sessions
    });
  } catch (error) {
    console.error('Get active sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching active sessions',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/student/notifications
 * @desc    Get notifications for student
 */
const getNotifications = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const notifications = await Notification.find({ userId: studentId })
      .sort({ createdAt: -1 })
      .limit(20);
    res.status(200).json({
      success: true,
      notifications
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message
    });
  }
};

/**
 * @route   PATCH /api/student/notifications/:notificationId/read
 * @desc    Mark notification as read
 */
const markNotificationRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const studentId = req.user.userId;
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId: studentId },
      { isRead: true },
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
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message
    });
  }
};

// Additional functions for route compatibility
const markAttendanceQR = scanQRCode; // Alias
const markAttendanceOnline = joinOnlineSession; // Alias

const getAttendanceHistory = async (req, res) => {
  try {
    const studentId = req.user.userId;
    // Fix incorrect populate: 'subjectId' → 'subject'
    const attendance = await Attendance.find({ studentId })
      .populate('subject', 'subjectName')
      .sort({ date: -1 });
    res.status(200).json({
      success: true,
      attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance history',
      error: error.message
    });
  }
};

const getAttendanceBySubject = getAttendanceDetails; // Alias

const getAttendanceStats = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const attendanceRecords = await Attendance.find({ studentId });
    const totalClasses = attendanceRecords.length;
    const attendedClasses = attendanceRecords.filter(r => r.isPresent).length;
    const percentage = totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 0;
    
    res.status(200).json({
      success: true,
      stats: {
        totalClasses,
        attendedClasses,
        absentClasses: totalClasses - attendedClasses,
        percentage: percentage.toFixed(2)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance stats',
      error: error.message
    });
  }
};

const submitODRequest = requestOD; // Alias

const getODRequestById = async (req, res) => {
  try {
    const { requestId } = req.params;
    const studentId = req.user.userId;
    // Fix incorrect populate: 'subjectId' → 'subject'
    const odRequest = await ODRequest.findOne({ _id: requestId, studentId })
      .populate('subject', 'subjectName');
    if (!odRequest) {
      return res.status(404).json({
        success: false,
        message: 'OD request not found'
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

const cancelODRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const studentId = req.user.userId;
    const odRequest = await ODRequest.findOne({ _id: requestId, studentId });
    if (!odRequest) {
      return res.status(404).json({
        success: false,
        message: 'OD request not found'
      });
    }
    if (odRequest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending OD requests can be cancelled'
      });
    }
    await ODRequest.findByIdAndDelete(requestId);
    res.status(200).json({
      success: true,
      message: 'OD request cancelled successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling OD request',
      error: error.message
    });
  }
};

const getTodayClasses = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const subjects = await Subject.find({ students: studentId });
    const subjectIds = subjects.map(s => s._id);
    
    // Fix incorrect populate: 'subjectId' → 'subject'
    const sessions = await Session.find({
      subjectId: { $in: subjectIds },
      startTime: { $gte: today, $lt: tomorrow }
    }).populate('subject', 'subjectName').populate('teacherId', 'name');
    
    res.status(200).json({
      success: true,
      classes: sessions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching today\'s classes',
      error: error.message
    });
  }
};

const getAttendanceReport = async (req, res) => {
  try {
    const studentId = req.user.userId;
    // Fix incorrect populate: 'subjectId' → 'subject'
    const attendanceRecords = await Attendance.find({ studentId })
      .populate('subject', 'subjectName')
      .sort({ date: -1 });
    
    const subjectWise = {};
    attendanceRecords.forEach(record => {
      const subId = record.subject._id.toString();
      if (!subjectWise[subId]) {
        subjectWise[subId] = {
          subject: record.subject,
          total: 0,
          present: 0,
          absent: 0
        };
      }
      subjectWise[subId].total++;
      if (record.isPresent) {
        subjectWise[subId].present++;
      } else {
        subjectWise[subId].absent++;
      }
    });
    
    Object.values(subjectWise).forEach(sub => {
      sub.percentage = sub.total > 0 ? ((sub.present / sub.total) * 100).toFixed(2) : 0;
    });
    
    res.status(200).json({
      success: true,
      report: {
        studentId,
        subjectWise: Object.values(subjectWise),
        totalRecords: attendanceRecords.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error generating attendance report',
      error: error.message
    });
  }
};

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

const markAllNotificationsRead = async (req, res) => {
  try {
    const studentId = req.user.userId;
    await Notification.updateMany(
      { userId: studentId, isRead: false },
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

// Export all controller methods explicitly for route mapping
module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  getSubjects,
  getAttendanceDetails,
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
  getAttendanceReport,
  scanQRCode,
  joinOnlineSession,
  submitPollAnswer,
  requestOD,
  getActiveSessions,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};