/**
 * server/utils/qrcode.util.js
 * Utilities for QR code generation, validation, and related helpers.
 */
const QRCode = require('qrcode');
const crypto = require('crypto');

/**
 * Generate QR code data URL
 * @param {Object|string} data - Data to encode in QR code
 * @returns {Promise<string>} QR code data URL
 */
async function generateQRCode(data) {
  try {
    const qrData = typeof data === 'string' ? data : JSON.stringify(data);
    return await QRCode.toDataURL(qrData, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'H'
    });
  } catch (error) {
    console.error('QR code generation error:', error);
    throw new Error('Failed to generate QR code');
  }
}

/**
 * Generate QR code buffer (for saving to file)
 * @param {Object|string} data - Data to encode
 * @returns {Promise<Buffer>} QR code buffer
 */
async function generateQRCodeBuffer(data) {
  try {
    const qrData = typeof data === 'string' ? data : JSON.stringify(data);
    return await QRCode.toBuffer(qrData, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: 'H'
    });
  } catch (error) {
    console.error('QR code buffer generation error:', error);
    throw new Error('Failed to generate QR code buffer');
  }
}

/**
 * Generate secure random token
 * @param {number} length - Token length in bytes (default: 32)
 * @returns {string} Secure random token
 */
function generateSecureToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Generate multiple rotating QR codes for attendance
 * @param {string} sessionId - Session ID
 * @param {number} count - Number of QR codes (default: 3)
 * @param {number} intervalSeconds - Validity interval in seconds (default: 3)
 * @returns {Promise<Array>} Array of QR code objects
 */
async function generateRotatingQRCodes(sessionId, count = 3, intervalSeconds = 3) {
  try {
    const qrCodes = [];
    const startTime = Date.now();

    for (let i = 0; i < count; i++) {
      const token = generateSecureToken();

      const qrData = {
        sessionId,
        token,
        index: i,
        timestamp: startTime,
        validFrom: startTime + (i * intervalSeconds * 1000),
        validUntil: startTime + ((i + 1) * intervalSeconds * 1000)
      };

      const qrCodeImage = await generateQRCode(qrData);

      qrCodes.push({
        token,
        qrCode: qrCodeImage,
        qrData,
        validFrom: new Date(qrData.validFrom),
        validUntil: new Date(qrData.validUntil),
        used: false,
        index: i
      });
    }

    return qrCodes;
  } catch (error) {
    console.error('Rotating QR codes generation error:', error);
    throw new Error('Failed to generate rotating QR codes');
  }
}

/**
 * Verify QR code token validity
 * @param {string} token - Token to verify
 * @param {Array} qrCodes - Array of QR code objects
 * @returns {Object} Validation result
 */
function verifyQRToken(token, qrCodes) {
  try {
    const qrCode = qrCodes.find(qr => qr.token === token);
    if (!qrCode) return { valid: false, reason: 'Invalid token' };
    if (qrCode.used) return { valid: false, reason: 'QR code already used' };
    const now = new Date();
    if (now < qrCode.validFrom || now > qrCode.validUntil) {
      return { valid: false, reason: 'QR code expired' };
    }
    return { valid: true, qrCode };
  } catch (error) {
    console.error('QR token verification error:', error);
    return { valid: false, reason: 'Verification failed' };
  }
}

/**
 * Calculate remaining QR validity time (in seconds)
 * @param {Date} validUntil - QR expiry time
 * @returns {number} Remaining seconds
 */
function getRemainingValidity(validUntil) {
  const now = new Date();
  return Math.max(0, Math.floor((validUntil - now) / 1000));
}

/**
 * Check if QR code is currently valid
 * @param {Object} qrCode - QR code object
 * @returns {boolean} True if valid, false otherwise
 */
function isQRCodeValid(qrCode) {
  const now = new Date();
  return (
    !qrCode.used &&
    now >= qrCode.validFrom &&
    now <= qrCode.validUntil
  );
}

/**
 * Get currently active QR code from array
 * @param {Array} qrCodes - Array of QR code objects
 * @returns {Object|null} Currently active QR code
 */
function getActiveQRCode(qrCodes) {
  const now = new Date();
  return qrCodes.find(qr =>
    !qr.used &&
    now >= qr.validFrom &&
    now <= qr.validUntil
  ) || null;
}

/**
 * Generate QR code for student verification
 * @param {string} studentId - Student ID
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object>} QR code object with verification data
 */
async function generateStudentVerificationQR(studentId, sessionId) {
  try {
    const verificationData = {
      studentId,
      sessionId,
      timestamp: Date.now(),
      token: generateSecureToken(),
      type: 'student_verification'
    };

    const qrCode = await generateQRCode(verificationData);

    return {
      qrCode,
      verificationData,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
    };
  } catch (error) {
    console.error('Student verification QR generation error:', error);
    throw new Error('Failed to generate student verification QR');
  }
}

/**
 * Generate batch QR codes for multiple students
 * @param {Array} students - Array of student objects
 * @param {string} sessionId - Session ID
 * @returns {Promise<Array>} Array of QR code objects
 */
async function generateBatchQRCodes(students, sessionId) {
  try {
    const qrCodes = [];

    for (const student of students) {
      const qrData = {
        studentId: student._id || student.id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        sessionId,
        timestamp: Date.now(),
        token: generateSecureToken()
      };

      const qrCode = await generateQRCode(qrData);

      qrCodes.push({
        student: {
          id: student._id || student.id,
          name: student.name,
          rollNumber: student.rollNumber
        },
        qrCode,
        qrData
      });
    }

    return qrCodes;
  } catch (error) {
    console.error('Batch QR generation error:', error);
    throw new Error('Failed to generate batch QR codes');
  }
}

/**
 * Decode QR code data
 * @param {string} qrCodeData - QR code data string
 * @returns {Object} Decoded QR data or original string
 */
function decodeQRData(qrCodeData) {
  try {
    return JSON.parse(qrCodeData);
  } catch (_) {
    return { data: qrCodeData };
  }
}

/**
 * Generate QR code with logo/image overlay.
 * NOTE: Only generates standard QR code for now.
 * @param {Object|string} data - Data to encode
 * @param {string|null} logoPath - Path to logo image (unused)
 * @returns {Promise<string>} QR code data URL
 */
async function generateQRCodeWithLogo(data, logoPath = null) {
  try {
    // TODO: Implement logo overlay functionality
    return await generateQRCode(data);
  } catch (error) {
    console.error('QR code with logo generation error:', error);
    throw new Error('Failed to generate QR code with logo');
  }
}

/**
 * Validate QR code scan timing
 * @param {Date|string|number} scanTime - When QR was scanned
 * @param {Date|string|number} validFrom - QR valid from
 * @param {Date|string|number} validUntil - QR valid until
 * @returns {Object} Validation result
 */
function validateScanTiming(scanTime, validFrom, validUntil) {
  const scan = new Date(scanTime);
  const from = new Date(validFrom);
  const until = new Date(validUntil);

  if (scan < from) {
    return {
      valid: false,
      reason: 'QR code not yet valid',
      timeUntilValid: Math.ceil((from - scan) / 1000)
    };
  }

  if (scan > until) {
    return {
      valid: false,
      reason: 'QR code expired',
      expiredFor: Math.ceil((scan - until) / 1000)
    };
  }

  return {
    valid: true,
    remainingTime: Math.ceil((until - scan) / 1000)
  };
}

/**
 * Generate QR code statistics
 * @param {Array} qrCodes - Array of QR code objects
 * @returns {Object} Statistics object
 */
function getQRCodeStatistics(qrCodes) {
  const total = qrCodes.length;
  const used = qrCodes.filter(qr => qr.used).length;
  const now = new Date();
  const expired = qrCodes.filter(qr => now > qr.validUntil && !qr.used).length;
  const active = qrCodes.filter(qr => isQRCodeValid(qr)).length;

  return {
    total,
    used,
    expired,
    active,
    unused: total - used,
    usageRate: total > 0 ? ((used / total) * 100).toFixed(2) : 0
  };
}

module.exports = {
  generateQRCode,
  generateQRCodeBuffer,
  generateSecureToken,
  generateRotatingQRCodes,
  verifyQRToken,
  getRemainingValidity,
  isQRCodeValid,
  getActiveQRCode,
  generateStudentVerificationQR,
  generateBatchQRCodes,
  decodeQRData,
  generateQRCodeWithLogo,
  validateScanTiming,
  getQRCodeStatistics
};