// utils/helpers.js

/**
 * Calculate attendance percentage
 * @param {number} attended
 * @param {number} total
 * @returns {number}
 */
function calculateAttendancePercentage(attended, total) {
  if (total === 0) return 0;
  return parseFloat(((attended / total) * 100).toFixed(2));
}

/**
 * Check if attendance is below threshold
 * @param {number} percentage
 * @param {number} threshold
 * @returns {boolean}
 */
function isLowAttendance(percentage, threshold = 75) {
  return percentage < threshold;
}

/**
 * Format date to a readable string
 * @param {Date|string|number} date
 * @returns {string}
 */
function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Format time to a readable string
 * @param {Date|string|number} date
 * @returns {string}
 */
function formatTime(date) {
  return new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format date and time together
 * @param {Date|string|number} date
 * @returns {string}
 */
function formatDateTime(date) {
  return new Date(date).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Get date range for current week
 * @returns {{start: Date, end: Date}}
 */
function getCurrentWeekRange() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const start = new Date(now);
  start.setDate(now.getDate() - dayOfWeek);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

/**
 * Get date range for current month
 * @returns {{start: Date, end: Date}}
 */
function getCurrentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  return { start, end };
}

/**
 * Get academic year range. Academic year starts in July.
 * @returns {{start: Date, end: Date}}
 */
function getAcademicYearRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const startYear = month >= 6 ? year : year - 1;
  const start = new Date(startYear, 6, 1);
  const end = new Date(startYear + 1, 5, 30, 23, 59, 59, 999);
  return { start, end };
}

/**
 * Check if given date is today
 * @param {Date|string|number} date
 * @returns {boolean}
 */
function isToday(date) {
  const today = new Date();
  const checkDate = new Date(date);
  return today.toDateString() === checkDate.toDateString();
}

/**
 * Generate a random password
 * @param {number} length
 * @returns {string}
 */
function generateRandomPassword(length = 8) {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }
  return password;
}

/**
 * Paginate array
 * @param {Array} array
 * @param {number} page
 * @param {number} limit
 * @returns {{data: Array, total: number, page: number, pages: number}}
 */
function paginate(array, page = 1, limit = 10) {
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  return {
    data: array.slice(startIndex, endIndex),
    total: array.length,
    page: parseInt(page),
    pages: Math.ceil(array.length / limit),
  };
}

/**
 * Sort array of objects by key
 * @param {Array} array
 * @param {string} key
 * @param {string} order
 * @returns {Array}
 */
function sortByKey(array, key, order = 'asc') {
  return array.sort((a, b) => {
    if (order === 'asc') {
      return a[key] > b[key] ? 1 : -1;
    } else {
      return a[key] < b[key] ? 1 : -1;
    }
  });
}

/**
 * Group array by key
 * @param {Array} array
 * @param {string} key
 * @returns {Object}
 */
function groupBy(array, key) {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
}

/**
 * Remove duplicates from array (primitive values or objects by key)
 * @param {Array} array
 * @param {string|null} key
 * @returns {Array}
 */
function removeDuplicates(array, key = null) {
  if (!key) {
    return [...new Set(array)];
  }
  const seen = new Set();
  return array.filter(item => {
    const k = item[key];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Calculate days between two dates
 * @param {Date|string|number} date1
 * @param {Date|string|number} date2
 * @returns {number}
 */
function daysBetween(date1, date2) {
  const oneDay = 24 * 60 * 60 * 1000;
  const firstDate = new Date(date1);
  const secondDate = new Date(date2);
  return Math.round(Math.abs((firstDate - secondDate) / oneDay));
}

/**
 * Validate email format
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number (10 digits)
 * @param {string} phone
 * @returns {boolean}
 */
function isValidPhone(phone) {
  const phoneRegex = /^[0-9]{10}$/;
  return phoneRegex.test(phone);
}

/**
 * Sanitize string (remove HTML tags and special characters except @ . -)
 * @param {string} str
 * @returns {string}
 */
function sanitizeString(str) {
  return str
    .replace(/<[^>]*>/g, '')
    .replace(/[^\w\s@.-]/gi, '')
    .trim();
}

/**
 * Generate slug from string
 * @param {string} str
 * @returns {string}
 */
function generateSlug(str) {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/**
 * Capitalize first letter of each word
 * @param {string} str
 * @returns {string}
 */
function capitalizeWords(str) {
  return str.replace(/\b\w/g, char => char.toUpperCase());
}

/**
 * Truncate string with suffix
 * @param {string} str
 * @param {number} length
 * @param {string} suffix
 * @returns {string}
 */
function truncate(str, length, suffix = '...') {
  if (str.length <= length) return str;
  return str.substring(0, length) + suffix;
}

/**
 * Deep clone object (simple, not supporting functions/classes etc)
 * @param {Object} obj
 * @returns {Object}
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Check if object is empty
 * @param {Object} obj
 * @returns {boolean}
 */
function isEmpty(obj) {
  return Object.keys(obj).length === 0;
}

/**
 * Sleep for ms milliseconds
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 * @param {function} fn
 * @param {number} maxRetries
 * @param {number} delay
 * @returns {Promise<any>}
 */
async function retryWithBackoff(fn, maxRetries = 3, delay = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(delay * Math.pow(2, i));
    }
  }
}

/**
 * Generate OTP (string of digits)
 * @param {number} length
 * @returns {string}
 */
function generateOTP(length = 6) {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
}

/**
 * Calculate required classes to reach attendance target
 * @param {number} currentAttended
 * @param {number} currentTotal
 * @param {number} targetPercentage
 * @returns {{required: number, message: string, currentPercentage: number, projectedPercentage?: number}}
 */
function calculateRequiredClasses(currentAttended, currentTotal, targetPercentage = 75) {
  const currentPercentage = calculateAttendancePercentage(currentAttended, currentTotal);

  if (currentPercentage >= targetPercentage) {
    return {
      required: 0,
      message: 'Target already achieved',
      currentPercentage,
    };
  }

  let required = 0;
  let attended = currentAttended;
  let total = currentTotal;

  while (((attended / total) * 100) < targetPercentage) {
    attended++;
    total++;
    required++;
  }

  return {
    required,
    message: `Need to attend ${required} consecutive classes to reach ${targetPercentage}%`,
    currentPercentage,
    projectedPercentage: calculateAttendancePercentage(attended, total),
  };
}

/**
 * Calculate how many classes can be missed to stay above attendance threshold
 * @param {number} currentAttended
 * @param {number} currentTotal
 * @param {number} threshold
 * @returns {{canMiss: number, message: string, currentPercentage: number, projectedPercentage?: number}}
 */
function calculateClassesCanMiss(currentAttended, currentTotal, threshold = 75) {
  const currentPercentage = calculateAttendancePercentage(currentAttended, currentTotal);

  if (currentPercentage < threshold) {
    return {
      canMiss: 0,
      message: 'Already below threshold',
      currentPercentage,
    };
  }

  let canMiss = 0;
  let attended = currentAttended;
  let total = currentTotal;

  while (((attended / (total + 1)) * 100) >= threshold) {
    total++;
    canMiss++;
  }

  return {
    canMiss,
    message: `Can miss ${canMiss} classes without going below ${threshold}%`,
    currentPercentage,
    projectedPercentage: calculateAttendancePercentage(attended, total),
  };
}

/**
 * Format error response
 * @param {string} message
 * @param {number} statusCode
 * @param {Array} errors
 * @returns {{success: boolean, message: string, statusCode: number, errors: Array, timestamp: string}}
 */
function formatErrorResponse(message, statusCode = 500, errors = []) {
  return {
    success: false,
    message,
    statusCode,
    errors,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Format success response
 * @param {string} message
 * @param {Object} data
 * @returns {{success: boolean, message: string, timestamp: string, data?: Object}}
 */
function formatSuccessResponse(message, data = null) {
  const response = {
    success: true,
    message,
    timestamp: new Date().toISOString(),
  };
  if (data) {
    response.data = data;
  }
  return response;
}

/**
 * Get client IP address from request (Node/Express)
 * @param {Object} req
 * @returns {string}
 */
function getClientIP(req) {
  if (!req || !req.headers) return '';
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    ''
  );
}

/**
 * Convert date to IST timezone (naively adds 5.5h to current date's time)
 * @param {Date} date
 * @returns {Date}
 */
function toIST(date) {
  const d = new Date(date);
  const istOffset = 5.5 * 60 * 60 * 1000;
  return new Date(d.getTime() + istOffset);
}

/**
 * Get semester from date
 * Semester 1: July-December (6-11), Semester 2: January-June (0-5)
 * @param {Date|string|number} date
 * @returns {number}
 */
function getSemester(date) {
  const month = new Date(date).getMonth();
  return month >= 6 ? 1 : 2;
}

// ---- EXPORTS ----

module.exports = {
  calculateAttendancePercentage,
  isLowAttendance,
  formatDate,
  formatTime,
  formatDateTime,
  getCurrentWeekRange,
  getCurrentMonthRange,
  getAcademicYearRange,
  isToday,
  generateRandomPassword,
  paginate,
  sortByKey,
  groupBy,
  removeDuplicates,
  daysBetween,
  isValidEmail,
  isValidPhone,
  sanitizeString,
  generateSlug,
  capitalizeWords,
  truncate,
  deepClone,
  isEmpty,
  sleep,
  retryWithBackoff,
  generateOTP,
  calculateRequiredClasses,
  calculateClassesCanMiss,
  formatErrorResponse,
  formatSuccessResponse,
  getClientIP,
  toIST,
  getSemester,
};