// backend/services/analytics.service.js

function createAnalyticsService({
  Attendance,
  Session,
  Subject,
  User,
  Class
}) {
  /**
   * Get dashboard analytics for admin
   * @param {Date} startDate - Start date (optional)
   * @param {Date} endDate - End date (optional)
   * @returns {Promise<Object>} Dashboard analytics
   */
  async function getAdminDashboardAnalytics(startDate = null, endDate = null) {
    try {
      const dateFilter = {};
      if (startDate && endDate) {
        dateFilter.date = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      // Total counts
      const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
      const totalTeachers = await User.countDocuments({ role: 'teacher', isActive: true });
      const totalSubjects = await Subject.countDocuments();
      const totalClasses = await Class.countDocuments({ isActive: true });

      // Session statistics
      const totalSessions = await Session.countDocuments(dateFilter);
      const completedSessions = await Session.countDocuments({ ...dateFilter, status: 'completed' });
      const activeSessions = await Session.countDocuments({ ...dateFilter, status: 'active' });

      // Attendance statistics
      const attendanceRecords = await Attendance.find(dateFilter);
      const totalAttendanceRecords = attendanceRecords.length;
      const totalPresent = attendanceRecords.filter(a => a.status === 'present').length;
      const overallAttendancePercentage = totalAttendanceRecords > 0
        ? (totalPresent / totalAttendanceRecords) * 100
        : 0;

      // Low attendance students
      const lowAttendanceStudents = await getLowAttendanceStudents(75, startDate, endDate);

      // Department-wise statistics
      const departmentStats = await User.aggregate([
        { $match: { role: 'student', isActive: true } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]);

      // Session type distribution
      const sessionTypeStats = await Session.aggregate([
        ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]);

      return {
        overview: {
          totalStudents,
          totalTeachers,
          totalSubjects,
          totalClasses
        },
        sessions: {
          total: totalSessions,
          completed: completedSessions,
          active: activeSessions,
          typeDistribution: sessionTypeStats
        },
        attendance: {
          totalRecords: totalAttendanceRecords,
          totalPresent,
          totalAbsent: totalAttendanceRecords - totalPresent,
          overallPercentage: parseFloat(overallAttendancePercentage.toFixed(2))
        },
        alerts: {
          lowAttendanceCount: lowAttendanceStudents.length,
          lowAttendanceStudents: lowAttendanceStudents.slice(0, 10) // Top 10
        },
        departmentStats
      };
    } catch (error) {
      console.error('Get admin dashboard analytics error:', error);
      throw error;
    }
  }

  /**
   * Get teacher dashboard analytics
   * @param {String} teacherId - Teacher ID
   * @param {Date} startDate - Start date (optional)
   * @param {Date} endDate - End date (optional)
   * @returns {Promise<Object>} Teacher dashboard analytics
   */
  async function getTeacherDashboardAnalytics(teacherId, startDate = null, endDate = null) {
    try {
      const dateFilter = { teacher: teacherId };
      if (startDate && endDate) {
        dateFilter.date = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      // Get teacher's subjects
      const subjects = await Subject.find({ teachers: teacherId });
      const subjectIds = subjects.map(s => s._id);

      // Session statistics
      const totalSessions = await Session.countDocuments(dateFilter);
      const completedSessions = await Session.countDocuments({ ...dateFilter, status: 'completed' });
      const todaySessions = await Session.countDocuments({
        teacher: teacherId,
        date: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setHours(23, 59, 59, 999))
        }
      });

      // Attendance statistics for teacher's subjects
      const attendanceQuery = { subject: { $in: subjectIds } };
      if (startDate && endDate) {
        attendanceQuery.date = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      const attendanceRecords = await Attendance.find(attendanceQuery);
      const totalPresent = attendanceRecords.filter(a => a.status === 'present').length;
      const averageAttendance = attendanceRecords.length > 0
        ? (totalPresent / attendanceRecords.length) * 100
        : 0;

      // Subject-wise attendance
      const subjectWiseAttendance = await getSubjectWiseAttendance(subjectIds, startDate, endDate);

      // Low attendance students in teacher's subjects
      const lowAttendanceStudents = await getLowAttendanceStudentsBySubjects(subjectIds, 75);

      // Class-wise statistics
      const classStats = await Session.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: '$class',
            totalSessions: { $sum: 1 },
            avgAttendance: { $avg: '$attendancePercentage' }
          }
        },
        {
          $lookup: {
            from: 'classes',
            localField: '_id',
            foreignField: '_id',
            as: 'classInfo'
          }
        },
        { $unwind: '$classInfo' }
      ]);

      return {
        overview: {
          totalSubjects: subjects.length,
          totalSessions,
          completedSessions,
          todaySessions
        },
        attendance: {
          totalRecords: attendanceRecords.length,
          averagePercentage: parseFloat(averageAttendance.toFixed(2)),
          subjectWise: subjectWiseAttendance
        },
        alerts: {
          lowAttendanceCount: lowAttendanceStudents.length,
          lowAttendanceStudents: lowAttendanceStudents.slice(0, 10)
        },
        classStats
      };
    } catch (error) {
      console.error('Get teacher dashboard analytics error:', error);
      throw error;
    }
  }

  /**
   * Get student dashboard analytics
   * @param {String} studentId - Student ID
   * @param {Date} startDate - Start date (optional)
   * @param {Date} endDate - End date (optional)
   * @returns {Promise<Object>} Student dashboard analytics
   */
  async function getStudentDashboardAnalytics(studentId, startDate = null, endDate = null) {
    try {
      const dateFilter = { student: studentId };
      if (startDate && endDate) {
        dateFilter.date = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      // Get student's subjects
      // noinspection JSUnresolvedVariable
      const student = await User.findById(studentId);
      const subjects = await Subject.find({ students: studentId });

      // Overall attendance
      const attendanceRecords = await Attendance.find(dateFilter)
        .populate('subject', 'name code')
        .populate('session', 'type');

      const totalClasses = attendanceRecords.length;
      const presentClasses = attendanceRecords.filter(a => a.status === 'present').length;
      const overallPercentage = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 0;

      // Subject-wise attendance
      const subjectWise = {};
      for (const record of attendanceRecords) {
        const subId = record.subject._id.toString();
        if (!subjectWise[subId]) {
          subjectWise[subId] = {
            subject: record.subject,
            total: 0,
            present: 0,
            absent: 0,
            percentage: 0
          };
        }
        subjectWise[subId].total++;
        if (record.status === 'present') {
          subjectWise[subId].present++;
        } else {
          subjectWise[subId].absent++;
        }
      }

      // Calculate percentages and required classes
      const subjectWiseData = Object.values(subjectWise).map(sub => {
        const percentage = sub.total > 0 ? (sub.present / sub.total) * 100 : 0;
        const requiredClasses = calculateRequiredClasses(sub.present, sub.total, 75);
        const canMiss = calculateClassesCanMiss(sub.present, sub.total, 75);

        return {
          ...sub,
          percentage: parseFloat(percentage.toFixed(2)),
          requiredClasses,
          canMiss,
          status: percentage >= 75 ? 'good' : 'warning'
        };
      });

      // Today's attendance
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayAttendance = await Attendance.find({
        student: studentId,
        date: { $gte: today, $lt: tomorrow }
      }).populate('subject', 'name code');

      // Attendance trends (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const trendsData = await Attendance.find({
        student: studentId,
        date: { $gte: thirtyDaysAgo }
      }).sort({ date: 1 });

      const trends = calculateTrends(trendsData);

      return {
        overview: {
          totalSubjects: subjects.length,
          totalClasses,
          presentClasses,
          absentClasses: totalClasses - presentClasses,
          overallPercentage: parseFloat(overallPercentage.toFixed(2))
        },
        subjectWise: subjectWiseData,
        todayAttendance: {
          total: todayAttendance.length,
          records: todayAttendance
        },
        trends,
        alerts: subjectWiseData.filter(s => s.percentage < 75)
      };
    } catch (error) {
      console.error('Get student dashboard analytics error:', error);
      throw error;
    }
  }

  /**
   * Get subject-wise attendance
   * @param {Array} subjectIds - Array of subject IDs
   * @param {Date} startDate - Start date (optional)
   * @param {Date} endDate - End date (optional)
   * @returns {Promise<Array>} Subject-wise attendance data
   */
  async function getSubjectWiseAttendance(subjectIds, startDate = null, endDate = null) {
    try {
      const results = [];

      for (const subjectId of subjectIds) {
        const query = { subject: subjectId };
        if (startDate && endDate) {
          query.date = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
          };
        }

        const subject = await Subject.findById(subjectId);
        const attendanceRecords = await Attendance.find(query);

        const total = attendanceRecords.length;
        const present = attendanceRecords.filter(a => a.status === 'present').length;
        const percentage = total > 0 ? (present / total) * 100 : 0;

        results.push({
          subject: {
            _id: subject._id,
            name: subject.name,
            code: subject.code
          },
          totalClasses: total,
          presentClasses: present,
          absentClasses: total - present,
          percentage: parseFloat(percentage.toFixed(2))
        });
      }

      return results;
    } catch (error) {
      console.error('Get subject-wise attendance error:', error);
      throw error;
    }
  }

  /**
   * Get low attendance students
   * @param {Number} threshold - Threshold percentage
   * @param {Date} startDate - Start date (optional)
   * @param {Date} endDate - End date (optional)
   * @returns {Promise<Array>} Low attendance students
   */
  async function getLowAttendanceStudents(threshold = 75, startDate = null, endDate = null) {
    try {
      const dateFilter = {};
      if (startDate && endDate) {
        dateFilter.date = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      const attendanceData = await Attendance.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: '$student',
            totalClasses: { $sum: 1 },
            presentClasses: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }
          }
        },
        {
          $project: {
            studentId: '$_id',
            totalClasses: 1,
            presentClasses: 1,
            percentage: {
              $multiply: [
                { $divide: ['$presentClasses', '$totalClasses'] },
                100
              ]
            }
          }
        },
        {
          $match: {
            percentage: { $lt: threshold }
          }
        },
        { $sort: { percentage: 1 } }
      ]);

      // Populate student details
      const studentIds = attendanceData.map(d => d.studentId);
      const students = await User.find({ _id: { $in: studentIds } })
        .select('name rollNumber email department');

      const results = attendanceData.map(data => {
        const student = students.find(s => s._id.toString() === data.studentId.toString());
        return {
          student,
          totalClasses: data.totalClasses,
          presentClasses: data.presentClasses,
          percentage: parseFloat(data.percentage.toFixed(2))
        };
      });

      return results;
    } catch (error) {
      console.error('Get low attendance students error:', error);
      throw error;
    }
  }

  /**
   * Get low attendance students by subjects
   * @param {Array} subjectIds - Array of subject IDs
   * @param {Number} threshold - Threshold percentage
   * @returns {Promise<Array>} Low attendance students
   */
  async function getLowAttendanceStudentsBySubjects(subjectIds, threshold = 75) {
    try {
      const attendanceData = await Attendance.aggregate([
        { $match: { subject: { $in: subjectIds } } },
        {
          $group: {
            _id: { student: '$student', subject: '$subject' },
            totalClasses: { $sum: 1 },
            presentClasses: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }
          }
        },
        {
          $project: {
            studentId: '$_id.student',
            subjectId: '$_id.subject',
            totalClasses: 1,
            presentClasses: 1,
            percentage: {
              $multiply: [
                { $divide: ['$presentClasses', '$totalClasses'] },
                100
              ]
            }
          }
        },
        {
          $match: {
            percentage: { $lt: threshold }
          }
        },
        { $sort: { percentage: 1 } }
      ]);

      // Populate details
      const studentIds = [...new Set(attendanceData.map(d => d.studentId))];
      const subjects = await Subject.find({ _id: { $in: subjectIds } });
      const students = await User.find({ _id: { $in: studentIds } })
        .select('name rollNumber email');

      const results = attendanceData.map(data => {
        const student = students.find(s => s._id.toString() === data.studentId.toString());
        const subject = subjects.find(s => s._id.toString() === data.subjectId.toString());
        return {
          student,
          subject: {
            _id: subject._id,
            name: subject.name,
            code: subject.code
          },
          totalClasses: data.totalClasses,
          presentClasses: data.presentClasses,
          percentage: parseFloat(data.percentage.toFixed(2))
        };
      });

      return results;
    } catch (error) {
      console.error('Get low attendance students by subjects error:', error);
      throw error;
    }
  }


  /**
   * Calculate trends from attendance data
   * @param {Array} attendanceData - Array of attendance records
   * @returns {Object} Trends data
   */
  function calculateTrends(attendanceData) {
    const dailyData = {};
    const weeklyData = {};

    for (const record of attendanceData) {
      const dateStr = record.date.toISOString().split('T')[0];
      const week = getWeekNumber(record.date);

      // Daily
      if (!dailyData[dateStr]) {
        dailyData[dateStr] = { total: 0, present: 0 };
      }
      dailyData[dateStr].total++;
      if (record.status === 'present') {
        dailyData[dateStr].present++;
      }

      // Weekly
      if (!weeklyData[week]) {
        weeklyData[week] = { total: 0, present: 0 };
      }
      weeklyData[week].total++;
      if (record.status === 'present') {
        weeklyData[week].present++;
      }
    }

    const daily = Object.entries(dailyData).map(([date, data]) => ({
      date,
      percentage: data.total > 0 ? parseFloat(((data.present / data.total) * 100).toFixed(2)) : 0,
      present: data.present,
      total: data.total
    }));

    const weekly = Object.entries(weeklyData).map(([week, data]) => ({
      week,
      percentage: data.total > 0 ? parseFloat(((data.present / data.total) * 100).toFixed(2)) : 0,
      present: data.present,
      total: data.total
    }));

    return { daily, weekly };
  }

  /**
   * Helper: Calculate required classes
   */
  function calculateRequiredClasses(present, total, target = 75) {
    const current = total > 0 ? (present / total) * 100 : 0;
    if (current >= target) return 0;

    let required = 0;
    let p = present;
    let t = total;

    while (((p / t) * 100) < target) {
      p++;
      t++;
      required++;
      if (required > 1000) break;
    }

    return required;
  }

  /**
   * Helper: Calculate classes can miss
   */
  function calculateClassesCanMiss(present, total, threshold = 75) {
    const current = total > 0 ? (present / total) * 100 : 0;
    if (current < threshold) return 0;

    let canMiss = 0;
    let t = total;

    while (((present / (t + 1)) * 100) >= threshold) {
      t++;
      canMiss++;
      if (canMiss > 1000) break;
    }

    return canMiss;
  }

  /**
   * Helper: Get week number
   */
  function getWeekNumber(date) {
    const d = new Date(date);
    const week = Math.ceil((d.getDate()) / 7);
    return `${d.getFullYear()}-${d.getMonth() + 1}-W${week}`;
  }

  return {
    getAdminDashboardAnalytics,
    getTeacherDashboardAnalytics,
    getStudentDashboardAnalytics,
    getLowAttendanceStudents,
    getLowAttendanceStudentsBySubjects,
    getSubjectWiseAttendance,
    calculateRequiredClasses,
    calculateClassesCanMiss,
    calculateTrends,
    getWeekNumber
  };
}

module.exports = createAnalyticsService;