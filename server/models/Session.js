const { Schema, model, Types } = require('mongoose');

// Define scannedBy subdocument for QR codes
const scannedBySchema = new Schema(
  {
    student: { type: Types.ObjectId, ref: 'User', required: true },
    scannedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

// Define QR code subdocument for session schema
const qrCodeSchema = new Schema(
  {
    code: { type: String, required: true },
    index: { type: Number, default: 0 },
    generatedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    scannedBy: { type: [scannedBySchema], default: [] }
  },
  { _id: false }
);

// Define poll question subdocument for session schema
const pollQuestionSchema = new Schema(
  {
    question: { type: String, required: true },
    options: { type: [String], required: true },
    correctAnswer: { type: Number, required: true },
    category: { type: String }
  },
  { _id: false }
);

// Main Session Schema
const sessionSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      trim: true
    },
    teacher: {
      type: Types.ObjectId,
      ref: 'User',
      required: [true, 'Teacher is required']
    },
    subject: {
      type: Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required']
    },
    class: {
      type: Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class is required']
    },
    type: {
      type: String,
      enum: ['offline', 'online'],
      required: [true, 'Session type is required']
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
      default: Date.now
    },
    endTime: {
      type: Date
    },
    duration: {
      type: Number, // in minutes
      default: 45
    },
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed', 'cancelled'],
      default: 'active'
    },
    qrCodes: { type: [qrCodeSchema], default: [] },
    pollQuestions: { type: [pollQuestionSchema], default: [] },
    meetingLink: { type: String, trim: true },
    meetingId: { type: String, trim: true },
    meetingPassword: { type: String, trim: true },
    totalStudents: { type: Number, default: 0 },
    presentStudents: { type: Number, default: 0 },
    absentStudents: { type: Number, default: 0 },
    attendancePercentage: { type: Number, default: 0 },
    topic: { type: String, trim: true },
    notes: { type: String, trim: true },
    room: { type: String, trim: true }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Generate unique sessionId and set updatedAt before save
sessionSchema.pre('save', function (next) {
  if (!this.sessionId) {
    this.sessionId = `SES-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
  // timestamps plugin handles updatedAt
  next();
});

// Calculate absentStudents before save
sessionSchema.pre('save', function (next) {
  if (typeof this.totalStudents === 'number' && typeof this.presentStudents === 'number') {
    if (this.totalStudents > 0) {
      this.absentStudents = this.totalStudents - this.presentStudents;
    } else {
      this.absentStudents = 0;
    }
  }
  next();
});

// Indexes for query optimization
sessionSchema.index({ sessionId: 1 }, { unique: true });
sessionSchema.index({ teacher: 1, date: -1 });
sessionSchema.index({ subject: 1, date: -1 });
sessionSchema.index({ class: 1, date: -1 });
sessionSchema.index({ status: 1 });
sessionSchema.index({ date: -1 });
sessionSchema.index({ type: 1 });

// Virtuals
sessionSchema.virtual('durationMinutes').get(function () {
  if (this.endTime && this.startTime) {
    return Math.floor((this.endTime - this.startTime) / (1000 * 60));
  }
  return this.duration || 0;
});

sessionSchema.virtual('activeQRCount').get(function () {
  if (!Array.isArray(this.qrCodes) || this.qrCodes.length === 0) return 0;
  const now = new Date();
  return this.qrCodes.filter((qr) => qr.expiresAt > now).length;
});

// Instance Methods

sessionSchema.methods.calculateAttendance = function () {
  if (this.totalStudents > 0) {
    this.attendancePercentage = Math.round((this.presentStudents / this.totalStudents) * 100);
  } else {
    this.attendancePercentage = 0;
  }
  return this.attendancePercentage;
};

sessionSchema.methods.addQRCode = function (qrData) {
  this.qrCodes.push(qrData);
  return this;
};

sessionSchema.methods.getActiveQRCodes = function () {
  const now = new Date();
  if (!Array.isArray(this.qrCodes)) return [];
  return this.qrCodes.filter(qr => qr.expiresAt > now);
};

sessionSchema.methods.complete = async function () {
  this.status = 'completed';
  this.endTime = new Date();
  this.calculateAttendance();
  await this.save();
  return this;
};

sessionSchema.methods.cancel = async function (reason) {
  this.status = 'cancelled';
  this.notes = reason || 'Session cancelled';
  await this.save();
  return this;
};

// Static Methods

sessionSchema.statics.findActiveSessions = function () {
  return this.find({ status: 'active' })
    .populate('teacher', 'name email')
    .populate('subject', 'code name')
    .populate('class', 'name code')
    .sort({ startTime: -1 });
};

sessionSchema.statics.findByTeacher = function (teacherId, options = {}) {
  const {
    startDate = null,
    endDate = null,
    status = null,
    type = null
  } = options;

  const query = { teacher: teacherId };

  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  if (status) query.status = status;
  if (type) query.type = type;

  return this.find(query)
    .populate('subject', 'code name')
    .populate('class', 'name code')
    .sort({ date: -1, startTime: -1 });
};

sessionSchema.statics.findBySubject = function (subjectId, options = {}) {
  const query = { subject: subjectId };

  if (options.status) query.status = options.status;
  if (options.type) query.type = options.type;

  return this.find(query)
    .populate('teacher', 'name email')
    .populate('class', 'name code')
    .sort({ date: -1, startTime: -1 });
};

sessionSchema.statics.findTodaySessions = function (classId = null) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const query = {
    date: { $gte: today, $lt: tomorrow },
    status: { $in: ['scheduled', 'active'] }
  };

  if (classId) query.class = classId;

  return this.find(query)
    .populate('teacher', 'name email')
    .populate('subject', 'code name')
    .populate('class', 'name code')
    .sort({ startTime: 1 });
};

sessionSchema.statics.getSessionStats = function (filters = {}) {
  const matchStage = {};

  if (filters.teacher) matchStage.teacher = Types.ObjectId(filters.teacher);
  if (filters.subject) matchStage.subject = Types.ObjectId(filters.subject);
  if (filters.class) matchStage.class = Types.ObjectId(filters.class);
  if (filters.startDate || filters.endDate) {
    matchStage.date = {};
    if (filters.startDate) matchStage.date.$gte = new Date(filters.startDate);
    if (filters.endDate) matchStage.date.$lte = new Date(filters.endDate);
  }

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        avgAttendance: { $avg: '$attendancePercentage' },
        totalStudents: { $sum: '$totalStudents' },
        totalPresent: { $sum: '$presentStudents' }
      }
    }
  ]);
};

// Export model
module.exports = model('Session', sessionSchema);