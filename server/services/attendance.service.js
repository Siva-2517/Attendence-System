// server/services/attendance.service.js
const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const Subject = require('../models/Subject');
const notificationService = require('./notification.service');

const markAttendance = async ({
  studentId,
  sessionId,
  subjectId,
  classId,
  status,
  method,
  presencePercentage,
  pollsAnswered,
  pollsCorrect,
}) => {
  try {
    const existingAttendance = await Attendance.findOne({
      student: studentId,
      session: sessionId,
    });
    if (existingAttendance) throw new Error('Attendance already marked for this session');

    const session = await Session.findById(sessionId);
    if (!session) throw new Error('Session not found');

    const attendance = await Attendance.create({
      student: studentId,
      session: sessionId,
      subject: subjectId,
      class: classId,
      date: session.date,
      status: status || 'present',
      method: method || 'manual',
      presencePercentage: presencePercentage || 100,
      pollsAnswered: pollsAnswered || 0,
      pollsCorrect: pollsCorrect || 0,
      markedAt: new Date(),
    });

    await updateSessionStatistics(sessionId);
    await checkLowAttendance(studentId, subjectId);

    return attendance;
  } catch (error) {
    console.error('Mark attendance error:', error);
    throw error;
  }
};

const bulkMarkAttendance = async (attendanceData) => {
  try {
    const results = {
      success: [],
      failed: [],
    };

    for (const data of attendanceData) {
      try {
        const attendance = await markAttendance(data);
        results.success.push(attendance);
      } catch (error) {
        results.failed.push({
          data,
          error: error.message,
        });
      }
    }

    return results;
  } catch (error) {
    console.error('Bulk mark attendance error:', error);
    throw error;
  }
};

const updateSessionStatistics = async (sessionId) => {
  try {
    const session = await Session.findById(sessionId);
    if (!session) throw new Error('Session not found');

    const attendanceRecords = await Attendance.find({ session: sessionId });
    const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;
    const absentCount = session.totalStudents - presentCount;

    session.presentStudents = presentCount;
    session.absentStudents = absentCount;
    if (typeof session.calculateAttendance === 'function') {
      session.calculateAttendance();
    }
    await session.save();

    return session;
  } catch (error) {
    console.error('Update session statistics error:', error);
    throw error;
  }
};

const getStudentAttendanceSummary = async (studentId, subjectId = null) => {
  try {
    const query = { student: studentId };
    if (subjectId) query.subject = subjectId;

    const attendanceRecords = await Attendance.find(query)
      .populate('subject', 'name code')
      .populate('session', 'date type duration')
      .sort({ date: -1 });

    // Calculate based on hours
    let totalHours = 0;
    let attendedHours = 0;
    const subjectWise = {};
    
    for (const record of attendanceRecords) {
      const subId = record.subject._id.toString();
      const sessionDuration = record.session?.duration 
        ? record.session.duration / 60 // Convert minutes to hours
        : 1; // Default 1 hour per class
      
      if (!subjectWise[subId]) {
        subjectWise[subId] = {
          subject: record.subject,
          total: 0,
          present: 0,
          absent: 0,
          totalHours: 0,
          attendedHours: 0,
          percentage: 0,
        };
      }
      
      subjectWise[subId].total++;
      subjectWise[subId].totalHours += sessionDuration;
      totalHours += sessionDuration;
      
      if (record.status === 'present' || record.status === 'on-duty') {
        subjectWise[subId].present++;
        subjectWise[subId].attendedHours += sessionDuration;
        attendedHours += sessionDuration;
      } else {
        subjectWise[subId].absent++;
      }
    }
    
    // Calculate percentages based on hours
    Object.values(subjectWise).forEach((sub) => {
      sub.percentage = sub.totalHours > 0 
        ? parseFloat(((sub.attendedHours / sub.totalHours) * 100).toFixed(2))
        : 0;
      sub.totalHours = parseFloat(sub.totalHours.toFixed(2));
      sub.attendedHours = parseFloat(sub.attendedHours.toFixed(2));
    });
    
    const totalClasses = attendanceRecords.length;
    const presentClasses = attendanceRecords.filter((a) => a.status === 'present' || a.status === 'on-duty').length;
    const absentClasses = totalClasses - presentClasses;
    const percentage = totalHours > 0 ? (attendedHours / totalHours) * 100 : 0;

    return {
      overall: {
        totalClasses,
        presentClasses,
        absentClasses,
        totalHours: parseFloat(totalHours.toFixed(2)),
        attendedHours: parseFloat(attendedHours.toFixed(2)),
        percentage: parseFloat(percentage.toFixed(2)),
      },
      subjectWise: Object.values(subjectWise),
      recentRecords: attendanceRecords.slice(0, 10),
    };
  } catch (error) {
    console.error('Get student attendance summary error:', error);
    throw error;
  }
};

const getSubjectAttendanceSummary = async (subjectId, startDate = null, endDate = null) => {
  try {
    const query = { subject: subjectId };

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const attendanceRecords = await Attendance.find(query)
      .populate('student', 'name rollNumber')
      .sort({ date: -1 });

    const totalRecords = attendanceRecords.length;
    const presentRecords = attendanceRecords.filter((a) => a.status === 'present').length;

    const studentWise = {};
    for (const record of attendanceRecords) {
      const studId = record.student._id.toString();
      if (!studentWise[studId]) {
        studentWise[studId] = {
          student: record.student,
          total: 0,
          present: 0,
          absent: 0,
          percentage: 0,
        };
      }
      studentWise[studId].total++;
      if (record.status === 'present') {
        studentWise[studId].present++;
      } else {
        studentWise[studId].absent++;
      }
    }

    const studentList = Object.values(studentWise)
      .map((s) => ({
        ...s,
        percentage: parseFloat((s.total > 0 ? (s.present / s.total) * 100 : 0).toFixed(2)),
      }))
      .sort((a, b) => a.percentage - b.percentage);

    const lowAttendanceStudents = studentList.filter((s) => s.percentage < 75);

    return {
      overall: {
        totalRecords,
        presentRecords,
        absentRecords: totalRecords - presentRecords,
        percentage: parseFloat(
          (totalRecords > 0 ? (presentRecords / totalRecords) * 100 : 0).toFixed(2)
        ),
      },
      studentWise: studentList,
      lowAttendanceStudents,
      statistics: {
        excellentAttendance: studentList.filter((s) => s.percentage >= 90).length,
        goodAttendance: studentList.filter((s) => s.percentage >= 75 && s.percentage < 90).length,
        lowAttendance: studentList.filter((s) => s.percentage < 75).length,
      },
    };
  } catch (error) {
    console.error('Get subject attendance summary error:', error);
    throw error;
  }
};

const checkLowAttendance = async (studentId, subjectId) => {
  try {
    const summary = await getStudentAttendanceSummary(studentId, subjectId);
    const subjectData = summary.subjectWise.find((s) => s.subject._id.toString() === subjectId);

    if (subjectData && subjectData.percentage < 75) {
      await notificationService.sendLowAttendanceNotification(
        studentId,
        subjectData.subject,
        subjectData.percentage
      );

      const subject = await Subject.findById(subjectId).populate('teachers');

      if (subject && subject.teachers && subject.teachers.length > 0) {
        for (const teacher of subject.teachers) {
          await notificationService.sendTeacherLowAttendanceAlert(
            teacher._id,
            studentId,
            subject,
            subjectData.percentage
          );
        }
      }

      return true;
    }

    return false;
  } catch (error) {
    console.error('Check low attendance error:', error);
    return false;
  }
};

const getDefaulterList = async (subjectId = null, threshold = 75) => {
  try {
    const query = {};
    if (subjectId) query.subject = subjectId;

    const attendanceRecords = await Attendance.find(query)
      .populate('student', 'name rollNumber email')
      .populate('subject', 'name code');

    const studentSubjectMap = {};

    for (const record of attendanceRecords) {
      const key = `${record.student._id}-${record.subject._id}`;
      if (!studentSubjectMap[key]) {
        studentSubjectMap[key] = {
          student: record.student,
          subject: record.subject,
          total: 0,
          present: 0,
        };
      }
      studentSubjectMap[key].total++;
      if (record.status === 'present') {
        studentSubjectMap[key].present++;
      }
    }

    const defaulters = Object.values(studentSubjectMap)
      .map((item) => ({
        ...item,
        percentage: item.total > 0 ? (item.present / item.total) * 100 : 0,
      }))
      .filter((item) => item.percentage < threshold)
      .sort((a, b) => a.percentage - b.percentage);

    return defaulters;
  } catch (error) {
    console.error('Get defaulter list error:', error);
    throw error;
  }
};

const validateQRAttendance = async (studentId, sessionId, token) => {
  try {
    const session = await Session.findById(sessionId);

    if (!session) {
      return { valid: false, message: 'Session not found' };
    }

    if (session.status !== 'active') {
      return { valid: false, message: 'Session is not active' };
    }

    const qrCode = session.qrCodes?.find((qr) => qr.token === token);

    if (!qrCode) {
      return { valid: false, message: 'Invalid QR code' };
    }

    if (qrCode.used) {
      return { valid: false, message: 'QR code already used' };
    }

    const now = new Date();
    if (now < qrCode.validFrom || now > qrCode.validUntil) {
      return { valid: false, message: 'QR code expired' };
    }

    const existingAttendance = await Attendance.findOne({
      student: studentId,
      session: sessionId,
    });

    if (existingAttendance) {
      return { valid: false, message: 'Attendance already marked' };
    }

    return { valid: true, session, qrCode };
  } catch (error) {
    console.error('Validate QR attendance error:', error);
    return { valid: false, message: 'Validation error' };
  }
};

const validateOnlineAttendance = async (
  studentId,
  sessionId,
  presencePercentage,
  pollsCorrect
) => {
  try {
    const session = await Session.findById(sessionId);

    if (!session) {
      return { valid: false, message: 'Session not found' };
    }

    if (session.type !== 'online') {
      return { valid: false, message: 'Not an online session' };
    }

    if (presencePercentage < 85) {
      return {
        valid: false,
        message: `Presence must be at least 85%. Current: ${presencePercentage}%`,
      };
    }

    if (pollsCorrect < 3) {
      return {
        valid: false,
        message: `Must answer at least 3 polls correctly. Current: ${pollsCorrect}`,
      };
    }

    return { valid: true, session };
  } catch (error) {
    console.error('Validate online attendance error:', error);
    return { valid: false, message: 'Validation error' };
  }
};

module.exports = {
  markAttendance,
  bulkMarkAttendance,
  updateSessionStatistics,
  getStudentAttendanceSummary,
  getSubjectAttendanceSummary,
  checkLowAttendance,
  getDefaulterList,
  validateQRAttendance,
  validateOnlineAttendance,
};