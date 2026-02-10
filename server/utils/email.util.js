const nodemailer = require('nodemailer');

/**
 * Create and return a nodemailer transporter
 * @returns {import('nodemailer').Transporter}
 */
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT ? Number(process.env.EMAIL_PORT) : 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });
}

/**
 * Send a single email
 * @param {Object} options - {to, subject, html, text}
 * @returns {Promise<Object>} - {success, messageId, error}
 */
async function sendEmail(options) {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM || `"Attendance System" <${process.env.EMAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send welcome email to new user
 * @param {Object} user - User object
 * @param {String} password - Temporary password
 */
async function sendWelcomeEmail(user, password) {
  const subject = 'Welcome to Attendance Management System';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Welcome ${user.name}!</h2>
      <p>Your account has been created successfully.</p>
      <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3 style="margin-top: 0;">Login Credentials</h3>
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>Temporary Password:</strong> ${password}</p>
        <p><strong>Role:</strong> ${user.role}</p>
      </div>
      <p style="color: #e74c3c;"><strong>Important:</strong> Please change your password after first login.</p>
      <p>Login URL: <a href="${process.env.FRONTEND_URL}/login">${process.env.FRONTEND_URL}/login</a></p>
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
      <p style="color: #666; font-size: 12px;">
        This is an automated email. Please do not reply to this message.
      </p>
    </div>
  `;

  return sendEmail({
    to: user.email,
    subject,
    html
  });
}

/**
 * Send low attendance alert to student (and optionally parent)
 * @param {Object} student - Student object
 * @param {Object} subjectObj - Subject object
 * @param {Number} percentage - Attendance percentage
 */
async function sendLowAttendanceAlert(student, subjectObj, percentage) {
  const subjectText = `Low Attendance Alert - ${subjectObj.name}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #e74c3c; color: white; padding: 20px; border-radius: 5px 5px 0 0;">
        <h2 style="margin: 0;">⚠️ Low Attendance Alert</h2>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
        <p>Dear ${student.name},</p>
        <p>Your attendance in <strong>${subjectObj.name} (${subjectObj.code})</strong> has fallen below the required threshold.</p>
        <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0;">
          <p style="margin: 0;"><strong>Current Attendance:</strong> ${percentage.toFixed(2)}%</p>
          <p style="margin: 10px 0 0 0;"><strong>Required:</strong> 75%</p>
        </div>
        <p>Please ensure regular attendance to meet the minimum requirement. Contact your teacher if you have any concerns.</p>
        <p style="margin-top: 30px;">Best regards,<br>Academic Team</p>
      </div>
      <div style="padding: 15px; background-color: #f5f5f5; border-radius: 0 0 5px 5px; text-align: center;">
        <p style="margin: 0; color: #666; font-size: 12px;">
          Attendance Management System
        </p>
      </div>
    </div>
  `;

  // Notify student
  await sendEmail({
    to: student.email,
    subject: subjectText,
    html
  });

  // Notify parent/guardian if email exists
  if (student.parentEmail) {
    const parentHtml = html.replace(`Dear ${student.name}`, 'Dear Parent/Guardian');
    await sendEmail({
      to: student.parentEmail,
      subject: `Student Alert: ${subjectText}`,
      html: parentHtml
    });
  }
}

/**
 * Send OD request notification to teacher
 * @param {Object} teacher - Teacher object
 * @param {Object} student - Student object
 * @param {Object} odRequest - OD request object
 */
async function sendODRequestNotification(teacher, student, odRequest) {
  const subject = 'New On-Duty Request';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">New On-Duty Request</h2>
      <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <p><strong>Student:</strong> ${student.name} (${student.rollNumber})</p>
        <p><strong>Date:</strong> ${new Date(odRequest.date).toLocaleDateString()}</p>
        <p><strong>Reason:</strong> ${odRequest.reason}</p>
      </div>
      <p>Please review and approve/reject this request.</p>
      <a href="${process.env.FRONTEND_URL}/teacher/od-requests"
         style="display: inline-block; background-color: #3498db; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 10px;">
        Review Request
      </a>
    </div>
  `;

  return sendEmail({
    to: teacher.email,
    subject,
    html
  });
}

/**
 * Send OD request status update to student
 * @param {Object} student - Student object
 * @param {Object} odRequest - OD request object
 * @param {String} status - 'approved' or 'rejected'
 */
async function sendODStatusUpdate(student, odRequest, status) {
  const subject = `OD Request ${status.charAt(0).toUpperCase() + status.slice(1)}`;
  const statusColor = status === 'approved' ? '#27ae60' : '#e74c3c';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: ${statusColor}; color: white; padding: 20px; border-radius: 5px 5px 0 0;">
        <h2 style="margin: 0;">OD Request ${status.charAt(0).toUpperCase() + status.slice(1)}</h2>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
        <p>Dear ${student.name},</p>
        <p>Your On-Duty request has been <strong>${status}</strong>.</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Date:</strong> ${new Date(odRequest.date).toLocaleDateString()}</p>
          <p><strong>Reason:</strong> ${odRequest.reason}</p>
          ${odRequest.remarks ? `<p><strong>Remarks:</strong> ${odRequest.remarks}</p>` : ''}
        </div>
        <p>Best regards,<br>Academic Team</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: student.email,
    subject,
    html
  });
}

/**
 * Send password reset email
 * @param {Object} user - User object
 * @param {String} resetToken - Password reset token
 */
async function sendPasswordResetEmail(user, resetToken) {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const subject = 'Password Reset Request';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Password Reset Request</h2>
      <p>Hello ${user.name},</p>
      <p>You requested to reset your password. Click the button below to proceed:</p>
      <a href="${resetUrl}"
         style="display: inline-block; background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
        Reset Password
      </a>
      <p>Or copy and paste this link in your browser:</p>
      <p style="background-color: #f5f5f5; padding: 10px; border-radius: 3px; word-break: break-all;">
        ${resetUrl}
      </p>
      <p style="color: #e74c3c;"><strong>This link will expire in 1 hour.</strong></p>
      <p>If you didn't request this, please ignore this email.</p>
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
      <p style="color: #666; font-size: 12px;">
        For security reasons, this link can only be used once.
      </p>
    </div>
  `;

  return sendEmail({
    to: user.email,
    subject,
    html
  });
}

/**
 * Send attendance report email
 * @param {Object} recipient - Recipient object (student/parent/teacher)
 * @param {Object} report - Report data
 */
async function sendAttendanceReport(recipient, report) {
  const subject = `Attendance Report - ${report.period}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Attendance Report</h2>
      <p>Dear ${recipient.name},</p>
      <p>Here is your attendance report for <strong>${report.period}</strong>:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background-color: #3498db; color: white;">
            <th style="padding: 10px; text-align: left;">Subject</th>
            <th style="padding: 10px; text-align: center;">Total Classes</th>
            <th style="padding: 10px; text-align: center;">Attended</th>
            <th style="padding: 10px; text-align: center;">Percentage</th>
          </tr>
        </thead>
        <tbody>
          ${report.subjects.map((sub, index) => `
            <tr style="background-color: ${index % 2 === 0 ? '#f9f9f9' : 'white'};">
              <td style="padding: 10px; border: 1px solid #ddd;">${sub.name}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${sub.totalClasses}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${sub.attended}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center; color: ${sub.percentage < 75 ? '#e74c3c' : '#27ae60'};">
                ${sub.percentage.toFixed(2)}%
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin-top: 20px;">
        <p style="margin: 0;"><strong>Overall Attendance:</strong> ${report.overall}%</p>
      </div>
      <p style="margin-top: 30px;">Best regards,<br>Academic Team</p>
    </div>
  `;

  return sendEmail({
    to: recipient.email,
    subject,
    html
  });
}

/**
 * Send emails to multiple recipients (personalized)
 * @param {Array} recipients - Array of recipient objects {email, name}
 * @param {String} subject - Email subject
 * @param {String} html - Email HTML content (can use {{name}} placeholder)
 * @returns {Promise<Array>} - Array of result per recipient
 */
async function sendBulkEmails(recipients, subject, html) {
  const results = [];

  for (const recipient of recipients) {
    try {
      const personalizedHtml = html.replace(/{{name}}/g, recipient.name);
      const result = await sendEmail({
        to: recipient.email,
        subject,
        html: personalizedHtml
      });
      results.push({ email: recipient.email, ...result });
    } catch (error) {
      results.push({ email: recipient.email, success: false, error: error.message });
    }
  }

  return results;
YYY}

/**
 * Send a system announcement to a list of email addresses
 * @param {Array<String>} recipients - Array of user email addresses
 * @param {String} announcement - Announcement text
 */
async function sendAnnouncement(recipients, announcement) {
  const subject = 'Important Announcement';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #3498db; color: white; padding: 20px; border-radius: 5px 5px 0 0;">
        <h2 style="margin: 0;">📢 Announcement</h2>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
        <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0;">
          ${announcement}
        </div>
        <p style="margin-top: 30px;">Attendance Management System</p>
      </div>
    </div>
  `;

Y  // Map raw emails to {email, name}
  const users = recipients.map(email => ({ email, name: 'User' }));

  return sendBulkEmails(users, subject, html);
}

/**
 * Test email configuration by verifying transporter
 * @returns {Promise<Object>} - {success, message} or {success: false, error}
 */
async function testEmailConfig() {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('Email configuration is valid');
    return { success: true, message: 'Email configuration is valid' };
  } catch (error) {
    console.error('Email configuration error:', error);
    return { success: false, error: error.message };
  }
}

// Module exports
module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendLowAttendanceAlert,
  sendODRequestNotification,
  sendODStatusUpdate,
  sendPasswordResetEmail,
  sendAttendanceReport,
  sendBulkEmails,
  sendAnnouncement,
  testEmailConfig
};