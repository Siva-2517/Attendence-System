/**
 * Environment Configuration Module
 * Centralizes all environment variables with validation and defaults
 */

// Required modules for env and validation
const dotenv = require('dotenv');
const path = require('path');

// Load .env file
dotenv.config();

/**
 * Basic env object (legacy + quick access)
 */
const env = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
  NODE_ENV: process.env.NODE_ENV,
};

const requiredEnvVars = [
  'MONGODB_URI',
  'JWT_SECRET'
];

const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar] && !(envVar === 'MONGODB_URI' && process.env['MONGO_URI']));

if (missingEnvVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingEnvVars.forEach(envVar => console.error(`   - ${envVar}`));
  console.error('\nPlease create a .env file with all required variables.');
  process.exit(1);
}

const config = {
  // Server Configuration
  server: {
    port: parseInt(process.env.PORT, 10) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    isProd: process.env.NODE_ENV === 'production',
    isDev: process.env.NODE_ENV === 'development',
  },

  // Database Configuration
  database: {
    // ✅ SAFE ALIAS SUPPORT (DO NOT REMOVE)
    uri: process.env.MONGODB_URI || process.env.MONGO_URI,
    options: {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }
  },

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET,
    // ✅ SAFE ALIAS SUPPORT
    expire: process.env.JWT_EXPIRES_IN || '7d',
    cookieExpire: parseInt(process.env.JWT_COOKIE_EXPIRE, 10) || 7
  },

  // CORS Configuration
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    optionsSuccessStatus: 200
  },

  // Email Configuration
  email: {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: process.env.EMAIL_SECURE === 'true' || false,
    user: process.env.EMAIL_USER || '',
    password: process.env.EMAIL_PASSWORD || '',
    from: process.env.EMAIL_FROM || 'noreply@attendance.edu',
  },

  // File Upload Configuration
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 5242880,
    uploadPath: process.env.UPLOAD_PATH || './uploads',
    allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.pdf']
  },

  // QR Code Configuration
  qrCode: {
    expirySeconds: parseInt(process.env.QR_CODE_EXPIRY_SECONDS, 10) || 3,
    codesPerCycle: parseInt(process.env.QR_CODES_PER_CYCLE, 10) || 3,
    totalDuration: 10,
    width: 300,
    margin: 2,
    errorCorrectionLevel: 'H'
  },

  // Session Configuration
  session: {
    durationMinutes: parseInt(process.env.SESSION_DURATION_MINUTES, 10) || 45,
    minPresencePercentage: 85,
    minCorrectPolls: 3,
    totalPollQuestions: 5
  },

  // Attendance Configuration
  attendance: {
    minPercentage: 75,
    alertThreshold: 75,
    warningThreshold: 80,
    odAdvanceDays: 1
  },

  // Security Configuration
  security: {
    bcryptRounds: 10,
    rateLimitWindowMs: 15 * 60 * 1000,
    rateLimitMaxRequests: 100,
    loginRateLimitMaxRequests: 5,
    passwordMinLength: 6,
    passwordMaxLength: 128
  },

  // Biometric Configuration
  biometric: {
    faceRecognitionTimeout: 10000,
    fingerprintTimeout: 5000,
    maxRetries: 3
  },

  // Pagination Configuration
  pagination: {
    defaultLimit: 20,
    maxLimit: 100
  },

  // Date/Time Configuration
  datetime: {
    timezone: process.env.TZ || 'Asia/Kolkata',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: 'HH:mm:ss',
    datetimeFormat: 'YYYY-MM-DD HH:mm:ss'
  },

  // API Configuration
  api: {
    version: 'v1',
    prefix: '/api',
    timeout: 30000
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
    dir: process.env.LOG_DIR || './logs'
  },

  // Analytics Configuration
  analytics: {
    enablePowerBI: process.env.ENABLE_POWERBI === 'true' || false,
    powerBIWorkspaceId: process.env.POWERBI_WORKSPACE_ID || '',
    powerBIReportId: process.env.POWERBI_REPORT_ID || ''
  },

  // Video Conference Configuration
  videoConference: {
    zoomApiKey: process.env.ZOOM_API_KEY || '',
    zoomApiSecret: process.env.ZOOM_API_SECRET || '',
    googleMeetEnabled: process.env.GOOGLE_MEET_ENABLED === 'true' || false
  },

  // Mobile Configuration
  mobile: {
    androidMinVersion: '1.0.0',
    iosMinVersion: '1.0.0',
    forceUpdateBelow: '0.9.0'
  },

  // Feature Flags
  features: {
    biometricAuth: process.env.FEATURE_BIOMETRIC_AUTH !== 'false',
    onlineClasses: process.env.FEATURE_ONLINE_CLASSES !== 'false',
    qrAttendance: process.env.FEATURE_QR_ATTENDANCE !== 'false',
    odRequests: process.env.FEATURE_OD_REQUESTS !== 'false',
    analytics: process.env.FEATURE_ANALYTICS !== 'false',
    notifications: process.env.FEATURE_NOTIFICATIONS !== 'false',
    exportReports: process.env.FEATURE_EXPORT_REPORTS !== 'false'
  },

  // College Configuration
  college: {
    name: process.env.COLLEGE_NAME || 'Sri Shakthi Institute of Engineering and Technology',
    shortName: process.env.COLLEGE_SHORT_NAME || 'SIET',
    studentDomain: process.env.STUDENT_EMAIL_DOMAIN || 'srishakthi.ac.in',
    teacherDomain: process.env.TEACHER_EMAIL_DOMAIN || 'siet.ac.in',
    adminDomain: process.env.ADMIN_EMAIL_DOMAIN || 'edu.ac.in',
    address: process.env.COLLEGE_ADDRESS || '',
    phone: process.env.COLLEGE_PHONE || '',
    website: process.env.COLLEGE_WEBSITE || ''
  }
};

// Validate email domains
if (!config.college.studentDomain || !config.college.teacherDomain || !config.college.adminDomain) {
  console.warn('⚠️  Warning: Email domains not properly configured');
}

// Dev logging
if (config.server.isDev) {
  console.log('📋 Configuration loaded:');
  console.log(`   - Environment: ${config.server.nodeEnv}`);
  console.log(`   - Port: ${config.server.port}`);
  console.log(`   - Database: ${config.database.uri.includes('mongodb') ? 'MongoDB' : 'Unknown'}`);
  console.log(`   - Frontend URL: ${config.cors.origin}`);
  console.log(`   - QR Expiry: ${config.qrCode.expirySeconds}s`);
  console.log(`   - Min Attendance: ${config.attendance.minPercentage}%`);
}

/**
 * COMMONJS COMPATIBILITY EXPORTS (CRITICAL)
 * Do NOT remove – required for database.js & middleware
 */
const server = config.server;
const database = config.database;
const jwt = config.jwt;
const cors = config.cors;
const email = config.email;
const upload = config.upload;
const qrCode = config.qrCode;
const session = config.session;
const attendance = config.attendance;
const security = config.security;
const biometric = config.biometric;
const pagination = config.pagination;
const datetime = config.datetime;
const api = config.api;
const logging = config.logging;
const analytics = config.analytics;
const videoConference = config.videoConference;
const mobile = config.mobile;
const features = config.features;
const college = config.college;

module.exports = { env, server, database, jwt, cors, email, upload, qrCode, session, attendance, security, biometric, pagination, datetime, api, logging, analytics, videoConference, mobile, features, college };
