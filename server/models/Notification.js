const { Schema, model, Types } = require('mongoose');

// Related data as a subdocument, to keep field type validation optimal
const relatedDataSchema = new Schema(
  {
    attendance: {
      type: Types.ObjectId,
      ref: 'Attendance'
    },
    session: {
      type: Types.ObjectId,
      ref: 'Session'
    },
    odRequest: {
      type: Types.ObjectId,
      ref: 'ODRequest'
    },
    subject: {
      type: Types.ObjectId,
      ref: 'Subject'
    },
    class: {
      type: Types.ObjectId,
      ref: 'Class'
    }
  },
  { _id: false }
);

// Action button (optional)
const actionSchema = new Schema(
  {
    label: { type: String, trim: true },
    url: { type: String, trim: true },
    type: {
      type: String,
      enum: ['internal', 'external', 'modal']
    }
  },
  { _id: false }
);

const notificationSchema = new Schema(
  {
    recipient: {
      type: Types.ObjectId,
      ref: 'User',
      required: true
    },
    recipientRole: {
      type: String,
      enum: ['student', 'teacher', 'admin'],
      required: true
    },
    sender: {
      type: Types.ObjectId,
      ref: 'User'
    },
    type: {
      type: String,
      enum: [
        'attendance-low',
        'attendance-warning',
        'attendance-marked',
        'od-request-submitted',
        'od-request-approved',
        'od-request-rejected',
        'session-started',
        'session-reminder',
        'biometric-verified',
        'biometric-required',
        'password-changed',
        'account-created',
        'account-updated',
        'system-alert',
        'general'
      ],
      required: true
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: 200
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: 1000
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    category: {
      type: String,
      enum: ['attendance', 'od-request', 'session', 'account', 'system', 'general'],
      default: 'general'
    },
    relatedData: {
      type: relatedDataSchema,
      default: undefined
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    },
    action: {
      type: actionSchema,
      default: undefined
    },
    // Status tracking
    isRead: {
      type: Boolean,
      default: false
    },
    readAt: Date,
    isArchived: {
      type: Boolean,
      default: false,
      index: true
    },
    archivedAt: Date,
    // Delivery tracking
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed'],
      default: 'pending'
    },
    deliveryMethod: {
      type: [
        {
          type: String,
          enum: ['in-app', 'email', 'sms', 'push']
        }
      ],
      default: ['in-app']
    },
    emailSent: {
      type: Boolean,
      default: false
    },
    emailSentAt: Date,
    smsSent: {
      type: Boolean,
      default: false
    },
    smsSentAt: Date,
    expiresAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Compound indexes for better query performance
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, type: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, createdAt: -1 });
notificationSchema.index({ priority: 1, isRead: 1 });
// TTL index for auto-deletion of expired notifications (also serves as regular index)
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, sparse: true });

// Virtual for formatted creation time
notificationSchema.virtual('timeAgo').get(function () {
  if (!this.createdAt) return '';
  const seconds = Math.floor((Date.now() - this.createdAt.getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return this.createdAt.toLocaleDateString();
});

// Instance methods
notificationSchema.methods.markAsRead = async function () {
  if (!this.isRead) {
    this.isRead = true;
    this.readAt = new Date();
    await this.save();
  }
  return this;
};

notificationSchema.methods.markAsUnread = async function () {
  if (this.isRead) {
    this.isRead = false;
    this.readAt = null;
    await this.save();
  }
  return this;
};

notificationSchema.methods.archive = async function () {
  if (!this.isArchived) {
    this.isArchived = true;
    this.archivedAt = new Date();
    await this.save();
  }
  return this;
};

notificationSchema.methods.unarchive = async function () {
  if (this.isArchived) {
    this.isArchived = false;
    this.archivedAt = null;
    await this.save();
  }
  return this;
};

// Static methods
notificationSchema.statics.createNotification = async function (data) {
  // This method serves as a single point of notification creation, with defaulting.
  return this.create({
    recipient: data.recipient,
    recipientRole: data.recipientRole,
    sender: data.sender,
    type: data.type,
    title: data.title,
    message: data.message,
    priority: data.priority || 'medium',
    category: data.category || 'general',
    relatedData: data.relatedData,
    metadata: data.metadata || {},
    action: data.action,
    deliveryMethod: data.deliveryMethod || ['in-app'],
    expiresAt: data.expiresAt
  });
};

notificationSchema.statics.getUnreadCount = function (userId) {
  return this.countDocuments({
    recipient: userId,
    isRead: false,
    isArchived: false
  });
};

notificationSchema.statics.markAllAsRead = function (userId) {
  return this.updateMany(
    { recipient: userId, isRead: false, isArchived: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
};

notificationSchema.statics.getUserNotifications = async function (userId, options = {}) {
  const {
    page = 1,
    limit = 20,
    type = null,
    isRead = null,
    priority = null,
    category = null
  } = options;

  const query = {
    recipient: userId,
    isArchived: false
  };
  if (type) query.type = type;
  if (isRead !== null) query.isRead = isRead;
  if (priority) query.priority = priority;
  if (category) query.category = category;

  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    this.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'name email profileImage')
      .populate('relatedData.subject', 'code name')
      .populate('relatedData.session', 'date startTime')
      .lean(),
    this.countDocuments(query)
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

notificationSchema.statics.cleanupOldNotifications = async function (daysOld = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  const result = await this.deleteMany({
    isRead: true,
    readAt: { $lt: cutoffDate }
  });
  return result.deletedCount;
};

notificationSchema.statics.createAttendanceAlert = async function (student, subject, attendancePercentage) {
  const isLow = attendancePercentage < 75;
  const title = isLow
    ? '🚨 Low Attendance Alert'
    : '⚠️ Attendance Warning';

  const message = isLow
    ? `Your attendance in ${subject.name} has dropped to ${attendancePercentage}%. Minimum required is 75%. Please attend classes regularly.`
    : `Your attendance in ${subject.name} is ${attendancePercentage}%. Keep it above 75% to meet requirements.`;

  return this.createNotification({
    recipient: student._id || student,
    recipientRole: 'student',
    type: 'attendance-low',
    title,
    message,
    priority: isLow ? 'high' : 'medium',
    category: 'attendance',
    relatedData: {
      subject: subject._id || subject
    },
    metadata: {
      attendancePercentage,
      subjectCode: subject.code
    },
    deliveryMethod: ['in-app', 'email']
  });
};

notificationSchema.statics.createODNotification = async function (odRequest, status) {
  const titles = {
    submitted: '📝 OD Request Submitted',
    approved: '✅ OD Request Approved',
    rejected: '❌ OD Request Rejected'
  };

  const messages = {
    submitted: `Your on-duty request for ${new Date(odRequest.date).toLocaleDateString()} has been submitted and is pending review.`,
    approved: `Your on-duty request for ${new Date(odRequest.date).toLocaleDateString()} has been approved.`,
    rejected: `Your on-duty request for ${new Date(odRequest.date).toLocaleDateString()} has been rejected.`
  };

  return this.createNotification({
    recipient: odRequest.student,
    recipientRole: 'student',
    type: `od-request-${status}`,
    title: titles[status],
    message: messages[status],
    priority: status === 'rejected' ? 'high' : 'medium',
    category: 'od-request',
    relatedData: {
      odRequest: odRequest._id
    },
    metadata: {
      requestDate: odRequest.date,
      status
    },
    deliveryMethod: ['in-app', 'email']
  });
};

notificationSchema.statics.createSessionReminder = async function (student, session, subject) {
  return this.createNotification({
    recipient: student._id || student,
    recipientRole: 'student',
    type: 'session-reminder',
    title: '🔔 Class Starting Soon',
    message: `Your ${subject.name} class is starting in 15 minutes. Please be ready to mark attendance.`,
    priority: 'medium',
    category: 'session',
    relatedData: {
      session: session._id || session,
      subject: subject._id || subject
    },
    metadata: {
      sessionTime: session.startTime,
      subjectCode: subject.code
    },
    expiresAt: session.startTime,
    deliveryMethod: ['in-app', 'push']
  });
};

// Pre-save middleware to set deliveryStatus to 'sent' on creation if needed
notificationSchema.pre('save', function (next) {
  if (this.isNew && (!this.deliveryStatus || this.deliveryStatus === 'pending')) {
    this.deliveryStatus = 'sent';
  }
  next();
});

module.exports = model('Notification', notificationSchema);