const mongoose = require('mongoose');

const { Schema, model, Types } = mongoose;

const locationSchema = new Schema(
  {
    latitude: {
      type: Number,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180
    }
  },
  { _id: false }
);

const attendanceSchema = new Schema(
  {
    student: {
      type: Types.ObjectId,
      ref: 'User',
      required: true
    },
    session: {
      type: Types.ObjectId,
      ref: 'Session',
      required: true
    },
    subject: {
      type: Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    class: {
      type: Types.ObjectId,
      ref: 'Class',
      required: true
    },
    date: {
      type: Date,
      required: true,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'on-duty', 'late'],
      required: true,
      default: 'absent'
    },
    // Verification method
    method: {
      type: String,
      enum: [
        'qr-code',
        'biometric-face',
        'biometric-fingerprint',
        'online-poll',
        'manual'
      ],
      required: true
    },
    // Online session tracking
    presencePercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    pollsAnswered: {
      type: Number,
      min: 0,
      default: 0
    },
    pollsCorrect: {
      type: Number,
      min: 0,
      default: 0
    },
    pollsTotal: {
      type: Number,
      min: 0,
      default: 0
    },
    markedAt: {
      type: Date,
      default: Date.now
    },
    markedBy: {
      type: Types.ObjectId,
      ref: 'User'
    },
    ipAddress: {
      type: String,
      trim: true
    },
    location: locationSchema,
    deviceInfo: {
      type: String,
      trim: true
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500
    },
    lateMinutes: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Compound index to prevent duplicate attendance for same session
attendanceSchema.index({ student: 1, session: 1 }, { unique: true });
// Other indexes for performance
attendanceSchema.index({ student: 1, subject: 1, date: -1 });
attendanceSchema.index({ student: 1, date: -1 });
attendanceSchema.index({ session: 1 });
attendanceSchema.index({ subject: 1, date: -1 });
attendanceSchema.index({ class: 1, date: -1 });
attendanceSchema.index({ status: 1 });
attendanceSchema.index({ date: -1 });

// Virtual for attendance score (for online sessions)
attendanceSchema.virtual('attendanceScore').get(function () {
  if (this.status !== 'present') return 0;

  if (this.method === 'online-poll') {
    const presenceScore = this.presencePercentage || 0;
    const pollScore =
      this.pollsTotal > 0
        ? (this.pollsCorrect / this.pollsTotal) * 100
        : 0;
    return Math.round((presenceScore + pollScore) / 2);
  }

  return 100;
});

// Virtual for formatted date
attendanceSchema.virtual('formattedDate').get(function () {
  return this.date
    ? this.date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : '';
});

// Static method to calculate student attendance for a subject
attendanceSchema.statics.calculateStudentAttendance = async function (
  studentId,
  subjectId
) {
  const [total, present, absent, late] = await Promise.all([
    this.countDocuments({ student: studentId, subject: subjectId }),
    this.countDocuments({
      student: studentId,
      subject: subjectId,
      status: { $in: ['present', 'on-duty'] }
    }),
    this.countDocuments({
      student: studentId,
      subject: subjectId,
      status: 'absent'
    }),
    this.countDocuments({
      student: studentId,
      subject: subjectId,
      status: 'late'
    })
  ]);

  const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

  return {
    total,
    present,
    absent,
    late,
    percentage
  };
};

// Static method to get overall attendance statistics
attendanceSchema.statics.getAttendanceStats = async function (filters = {}) {
  const matchStage = {};
  if (filters.student) matchStage.student = filters.student;
  if (filters.subject) matchStage.subject = filters.subject;
  if (filters.class) matchStage.class = filters.class;
  if (filters.session) matchStage.session = filters.session;
  if (filters.startDate || filters.endDate) {
    matchStage.date = {};
    if (filters.startDate) matchStage.date.$gte = new Date(filters.startDate);
    if (filters.endDate) matchStage.date.$lte = new Date(filters.endDate);
  }

  const stats = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const result = {
    total: 0,
    present: 0,
    absent: 0,
    onDuty: 0,
    late: 0,
    percentage: 0
  };

  stats.forEach((stat) => {
    result.total += stat.count;
    if (stat._id === 'present') result.present = stat.count;
    else if (stat._id === 'absent') result.absent = stat.count;
    else if (stat._id === 'on-duty') result.onDuty = stat.count;
    else if (stat._id === 'late') result.late = stat.count;
  });

  result.percentage =
    result.total > 0
      ? Math.round(((result.present + result.onDuty) / result.total) * 100)
      : 0;

  return result;
};

// Static method to get attendance by date range
attendanceSchema.statics.getAttendanceByDateRange = async function (
  studentId,
  subjectId,
  startDate,
  endDate
) {
  return this.find({
    student: studentId,
    subject: subjectId,
    date: { $gte: new Date(startDate), $lte: new Date(endDate) }
  })
    .populate('session', 'type startTime endTime')
    .populate('subject', 'code name')
    .sort({ date: -1 });
};

// Static method to find students with low attendance
attendanceSchema.statics.findLowAttendanceStudents = async function (
  subjectId,
  threshold = 75
) {
  const students = await this.aggregate([
    {
      $match: { subject: Types.ObjectId(subjectId) }
    },
    {
      $group: {
        _id: '$student',
        total: { $sum: 1 },
        present: {
          $sum: {
            $cond: [{ $in: ['$status', ['present', 'on-duty']] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        student: '$_id',
        total: 1,
        present: 1,
        percentage: {
          $cond: [
            { $gt: ['$total', 0] },
            { $multiply: [{ $divide: ['$present', '$total'] }, 100] },
            0
          ]
        }
      }
    },
    {
      $match: { percentage: { $lt: threshold } }
    },
    { $sort: { percentage: 1 } }
  ]);

  // Populate student details
  await model('Attendance').populate(students, {
    path: '_id',
    select: 'name rollNumber email'
  });

  return students;
};

// Static method to get monthly attendance report
attendanceSchema.statics.getMonthlyReport = async function (
  studentId,
  year,
  month
) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);

  return this.find({
    student: studentId,
    date: { $gte: startDate, $lte: endDate }
  })
    .populate('subject', 'code name')
    .populate('session', 'type startTime')
    .sort({ date: 1 });
};

// Static method to mark bulk attendance
attendanceSchema.statics.markBulkAttendance = async function (
  sessionId,
  studentIds,
  status,
  method,
  markedBy
) {
  const SessionModel = model('Session');
  const session = await SessionModel.findById(sessionId);
  if (!session) throw new Error('Session not found');

  const attendanceRecords = studentIds.map((studentId) => ({
    student: studentId,
    session: sessionId,
    subject: session.subject,
    class: session.class,
    date: session.date,
    status,
    method,
    markedBy,
    markedAt: new Date()
  }));

  return this.insertMany(attendanceRecords, { ordered: false });
};

// Method to update status
attendanceSchema.methods.updateStatus = async function (newStatus, notes = '') {
  this.status = newStatus;
  if (notes) this.notes = notes;
  await this.save();
  return this;
};

module.exports = model('Attendance', attendanceSchema);