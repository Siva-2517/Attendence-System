// notification.service.js (refactored for improved imports and dependency injection,
// and with unused methods removed)

const Notification = require('../models/Notification');
const User = require('../models/User');
const Subject = require('../models/Subject');
const emailUtil = require('../utils/email.util');

// Dependency-injected constructor for better testability and DI (optional)
function NotificationService({ NotificationModel = Notification, UserModel = User, SubjectModel = Subject, emailUtilImpl = emailUtil }) {
  this.Notification = NotificationModel;
  this.User = UserModel;
  this.Subject = SubjectModel;
  this.emailUtil = emailUtilImpl;
}

NotificationService.prototype.generateEmailTemplate = function(title, message, type) {
  const colors = {
    low_attendance: '#e74c3c',
    od_approved: '#27ae60',
    od_rejected: '#e74c3c',
    session_reminder: '#3498db',
    announcement: '#9b59b6',
    critical_alert: '#fd4a49',
    default: '#34495e'
  };
  const color = colors[type] || colors.default;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: ${color}; color: white; padding: 20px; border-radius: 5px 5px 0 0;">
        <h2 style="margin: 0;">${title}</h2>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 5px 5px;">
        <p style="color: #333; line-height: 1.6;">${message}</p>
        <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px; margin: 0;">
          This is an automated notification from the Attendance Management System.
        </p>
      </div>
    </div>
  `;
};

/**
 * Create notification
 */
NotificationService.prototype.createNotification = async function(data) {
  try {
    const {
      userId,
      type,
      title,
      message,
      relatedId,
      relatedModel,
      metadata,
      sendEmail
    } = data;

    const notification = await this.Notification.create({
      userId,
      type,
      title,
      message,
      relatedId,
      relatedModel,
      metadata,
      isRead: false
    });

    // Send email notification if enabled
    if (sendEmail) {
      const user = await this.User.findById(userId);
      if (user && user.email) {
        await this.emailUtil.sendEmail({
          to: user.email,
          subject: title,
          html: this.generateEmailTemplate(title, message, type)
        });
      }
    }

    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    throw error;
  }
};

/**
 * Send low attendance notification (student)
 */
NotificationService.prototype.sendLowAttendanceNotification = async function(studentId, subject, percentage) {
  try {
    const student = await this.User.findById(studentId);

    const notification = await this.createNotification({
      userId: studentId,
      type: 'low_attendance',
      title: 'Low Attendance Alert',
      message: `Your attendance in ${subject.name} (${subject.code}) has fallen to ${percentage.toFixed(2)}%. Minimum required is 75%.`,
      relatedId: subject._id,
      relatedModel: 'Subject',
      metadata: {
        subjectId: subject._id,
        percentage: percentage.toFixed(2),
        threshold: 75
      },
      sendEmail: true
    });

    // Send email alert
    await this.emailUtil.sendLowAttendanceAlert(student, subject, percentage);

    return notification;
  } catch (error) {
    console.error('Send low attendance notification error:', error);
    throw error;
  }
};

/**
 * Send teacher low attendance alert
 */
NotificationService.prototype.sendTeacherLowAttendanceAlert = async function(teacherId, studentId, subject, percentage) {
  try {
    const student = await this.User.findById(studentId);

    const notification = await this.createNotification({
      userId: teacherId,
      type: 'student_low_attendance',
      title: 'Student Low Attendance Alert',
      message: `Student ${student.name} (${student.rollNumber}) has ${percentage.toFixed(2)}% attendance in ${subject.name}.`,
      relatedId: studentId,
      relatedModel: 'User',
      metadata: {
        studentId,
        studentName: student.name,
        rollNumber: student.rollNumber,
        subjectId: subject._id,
        percentage: percentage.toFixed(2)
      }
    });

    return notification;
  } catch (error) {
    console.error('Send teacher low attendance alert error:', error);
    throw error;
  }
};

/**
 * Send OD request notification (to teacher)
 */
NotificationService.prototype.sendODRequestNotification = async function(teacherId, odRequest) {
  try {
    const student = await this.User.findById(odRequest.student);
    const teacher = await this.User.findById(teacherId);

    const notification = await this.createNotification({
      userId: teacherId,
      type: 'od_request',
      title: 'New OD Request',
      message: `${student.name} (${student.rollNumber}) has requested OD for ${new Date(odRequest.date).toLocaleDateString()}.`,
      relatedId: odRequest._id,
      relatedModel: 'ODRequest',
      metadata: {
        studentId: student._id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        date: odRequest.date,
        reason: odRequest.reason
      },
      sendEmail: true
    });

    // Send email notification
    await this.emailUtil.sendODRequestNotification(teacher, student, odRequest);

    return notification;
  } catch (error) {
    console.error('Send OD request notification error:', error);
    throw error;
  }
};

/**
 * Send OD status update notification (to student)
 */
NotificationService.prototype.sendODStatusNotification = async function(studentId, odRequest, status) {
  try {
    const student = await this.User.findById(studentId);

    const notification = await this.createNotification({
      userId: studentId,
      type: status === 'approved' ? 'od_approved' : 'od_rejected',
      title: `OD Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your OD request for ${new Date(odRequest.date).toLocaleDateString()} has been ${status}.`,
      relatedId: odRequest._id,
      relatedModel: 'ODRequest',
      metadata: {
        date: odRequest.date,
        reason: odRequest.reason,
        status,
        remarks: odRequest.reviewComments
      },
      sendEmail: true
    });

    // Send email notification
    await this.emailUtil.sendODStatusUpdate(student, odRequest, status);

    return notification;
  } catch (error) {
    console.error('Send OD status notification error:', error);
    throw error;
  }
};

/**
 * Send session reminder (to student)
 */
NotificationService.prototype.sendSessionReminder = async function(studentId, session) {
  try {
    const subject = await this.Subject.findById(session.subject);

    const notification = await this.createNotification({
      userId: studentId,
      type: 'session_reminder',
      title: 'Class Reminder',
      message: `Your ${subject.name} class starts at ${new Date(session.startTime).toLocaleTimeString()}.`,
      relatedId: session._id,
      relatedModel: 'Session',
      metadata: {
        sessionId: session._id,
        subjectId: subject._id,
        subjectName: subject.name,
        startTime: session.startTime,
        type: session.type
      }
    });

    return notification;
  } catch (error) {
    console.error('Send session reminder error:', error);
    throw error;
  }
};

/**
 * Send announcement (to multiple users)
 */
NotificationService.prototype.sendAnnouncement = async function(userIds, title, message, filters = {}) {
  try {
    let targetUsers = [];

    if (userIds && userIds.length > 0) {
      targetUsers = await this.User.find({ _id: { $in: userIds } });
    } else {
      // Apply filters
      const query = { isActive: true };
      if (filters.department) query.department = filters.department;
      if (filters.year) query.year = filters.year;
      if (filters.role) query.role = filters.role;
      targetUsers = await this.User.find(query);
    }

    const notifications = [];

    for (const user of targetUsers) {
      try {
        const notification = await this.createNotification({
          userId: user._id,
          type: 'announcement',
          title,
          message,
          metadata: {
            filters,
            broadcastType: userIds && userIds.length ? 'targeted' : 'filtered'
          },
          sendEmail: true
        });

        notifications.push(notification);
      } catch (error) {
        console.error(`Failed to send announcement to ${user._id}:`, error);
      }
    }

    // Send bulk emails
    const recipients = targetUsers.map(u => ({ email: u.email, name: u.name }));
    await this.emailUtil.sendAnnouncement(recipients, message);

    return notifications;
  } catch (error) {
    console.error('Send announcement error:', error);
    throw error;
  }
};

/**
 * Mark notification as read
 */
NotificationService.prototype.markAsRead = async function(notificationId) {
  try {
    return await this.Notification.findByIdAndUpdate(
      notificationId,
      { isRead: true, readAt: new Date() },
      { new: true }
    );
  } catch (error) {
    console.error('Mark notification as read error:', error);
    throw error;
  }
};

/**
 * Delete notification by ID
 */
NotificationService.prototype.deleteNotification = async function(notificationId) {
  try {
    return await this.Notification.findByIdAndDelete(notificationId);
  } catch (error) {
    console.error('Delete notification error:', error);
    throw error;
  }
};

/**
 * Delete all notifications for user
 */
NotificationService.prototype.deleteAllNotifications = async function(userId) {
  try {
    return await this.Notification.deleteMany({ userId });
  } catch (error) {
    console.error('Delete all notifications error:', error);
    throw error;
  }
};

/**
 * Get user notifications (with filters: isRead, type, limit)
 */
NotificationService.prototype.getUserNotifications = async function(userId, filters = {}) {
  try {
    const query = { userId };

    if (typeof filters.isRead === 'boolean') query.isRead = filters.isRead;
    if (filters.type) query.type = filters.type;
    const limit = filters.limit || 50;

    return await this.Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  } catch (error) {
    console.error('Get user notifications error:', error);
    throw error;
  }
};

/**
 * Get count of user's unread notifications
 */
NotificationService.prototype.getUnreadCount = async function(userId) {
  try {
    return await this.Notification.countDocuments({
      userId,
      isRead: false
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    throw error;
  }
};

/**
 * Send critical alert (with email)
 */
NotificationService.prototype.sendCriticalAlert = async function(userId, title, message) {
  try {
    const notification = await this.createNotification({
      userId,
      type: 'critical_alert',
      title: `🚨 ${title}`,
      message,
      metadata: {
        priority: 'high',
        requiresAction: true
      },
      sendEmail: true
    });
    // Optionally SMS or push
    return notification;
  } catch (error) {
    console.error('Send critical alert error:', error);
    throw error;
  }
};

/**
 * Cleanup old notifications (default: 90 days)
 */
NotificationService.prototype.cleanupOldNotifications = async function(daysOld = 90) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.Notification.deleteMany({
      createdAt: { $lt: cutoffDate },
      isRead: true
    });

    console.log(`Cleaned up ${result.deletedCount} old notifications`);
    return result;
  } catch (error) {
    console.error('Cleanup old notifications error:', error);
    throw error;
  }
};

module.exports = new NotificationService({});