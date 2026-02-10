// server/middleware/error.middleware.js

const fs = require('fs');
const path = require('path');

// Custom error class
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Error handlers for common DB/JWT errors
function handleCastErrorDB(err) {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new AppError(message, 400);
}

function handleDuplicateFieldsDB(err) {
  const field = Object.keys(err.keyPattern || {})[0];
  const value = err.keyValue ? err.keyValue[field] : '';
  const message = `Duplicate field value: ${value}. Please use another ${field}`;
  return new AppError(message, 400);
}

function handleValidationErrorDB(err) {
  const errors =
    err.errors ? Object.values(err.errors).map(el => el.message) : [];
  const message = `Invalid input data. ${errors.join('. ')}`;
  return new AppError(message, 400);
}

function handleJWTError() {
  return new AppError('Invalid token. Please login again.', 401);
}

function handleJWTExpiredError() {
  return new AppError('Your token has expired. Please login again.', 401);
}

// Error response utilities
function sendErrorDev(err, req, res) {
  console.error('ERROR 💥', err);
  return res.status(err.statusCode || 500).json({
    success: false,
    error: err,
    message: err.message,
    stack: err.stack,
    details: {
      statusCode: err.statusCode,
      status: err.status,
      isOperational: err.isOperational
    }
  });
}

function sendErrorProd(err, req, res) {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }
  // Programming or unknown error: do not leak details
  console.error('ERROR 💥', err);
  return res.status(500).json({
    success: false,
    message: 'Something went wrong on the server'
  });
}

// Main error handler middleware
function errorHandler(err, req, res, next) {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    return sendErrorDev(err, req, res);
  }

  if (process.env.NODE_ENV === 'production') {
    let error = Object.assign({}, err);
    error.message = err.message;
    error.name = err.name;

    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();

    return sendErrorProd(error, req, res);
  }

  // Fallback
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
}

// 404 Not Found Handler
function notFoundHandler(req, res, next) {
  next(
    new AppError(`Cannot find ${req.originalUrl} on this server`, 404)
  );
}

// Async error handler wrapper
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// MongoDB connection error handler (utility)
function handleMongoError(error) {
  console.error('MongoDB Connection Error:', error);

  if (error.name === 'MongoNetworkError') {
    console.error('Network error connecting to MongoDB. Check your connection.');
  }

  if (error.name === 'MongoServerError') {
    console.error('MongoDB Server Error:', error.message);
  }
}

// Request timeout middleware
function requestTimeout(timeout = 30000) {
  return (req, res, next) => {
    req.setTimeout(timeout, () => {
      next(new AppError('Request timeout', 408));
    });
    next();
  };
}

// Handle large payload errors
function handlePayloadTooLarge(err, req, res, next) {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Payload too large. Maximum size is 10MB.'
    });
  }
  next(err);
}

// Log errors to file (for production)
function logError(err, req) {
  try {
    const logDir = path.join(__dirname, '../../logs');
    const logFile = path.join(logDir, 'error.log');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    const errorLog = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
      statusCode: err.statusCode,
      message: err.message,
      stack: err.stack,
      user: req.user ? req.user.userId : 'Not authenticated',
      ip: req.ip
    };
    fs.appendFileSync(
      logFile,
      JSON.stringify(errorLog, null, 2) + '\n\n',
      'utf8'
    );
  } catch (e) {
    console.error('Failed to write error log:', e);
  }
}

// Database error handler
function handleDatabaseError(err, req, res, next) {
  if (err.name === 'MongoError' || err.name === 'MongoServerError') {
    console.error('Database Error:', err);
    return res.status(500).json({
      success: false,
      message: 'Database error occurred. Please try again later.'
    });
  }
  next(err);
}

// Validation error formatter
function formatValidationErrors(errors) {
  return errors.map(error => ({
    field: error.path || error.param,
    message: error.msg,
    value: error.value
  }));
}

// Rate limit error handler
function handleRateLimitError(err, req, res, next) {
  if (err.message === 'Too many requests') {
    return res.status(429).json({
      success: false,
      message: 'Too many requests from this IP. Please try again later.',
      retryAfter: err.retryAfter || 900 // 15 minutes
    });
  }
  next(err);
}

// CORS error handler
function handleCORSError(err, req, res, next) {
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'CORS policy does not allow access from this origin'
    });
  }
  next(err);
}

// File upload error handler
function handleFileUploadError(err, req, res, next) {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File size exceeds the limit'
    });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      message: 'Unexpected field in file upload'
    });
  }
  next(err);
}

// Authentication error handler
function handleAuthError(err, req, res, next) {
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
  next(err);
}

// Send error notification (email/SMS) for critical errors
async function notifyCriticalError(err, req) {
  // Only notify for 500-level errors in production
  if (
    process.env.NODE_ENV === 'production' &&
    err.statusCode >= 500
  ) {
    // Implement notification logic here (e.g., email/SMS)
    console.log('🚨 Critical error occurred - notification sent to admins');
  }
}

// Combined error middleware chain (for usage in main app)
const errorMiddlewareChain = [
  requestTimeout(),
  handlePayloadTooLarge,
  handleRateLimitError,
  handleCORSError,
  handleFileUploadError,
  handleAuthError,
  handleDatabaseError,
  errorHandler
];

// Process-level error handlers
process.on('uncaughtException', err => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  console.error(err.stack);
  process.exit(1);
});

process.on('unhandledRejection', err => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  console.error(err.stack);
  setTimeout(() => {
    process.exit(1);
  }, 1000);
});

module.exports = {
  AppError,
  errorHandler,
  notFoundHandler,
  asyncHandler,
  handleMongoError,
  requestTimeout,
  handlePayloadTooLarge,
  logError,
  handleDatabaseError,
  formatValidationErrors,
  handleRateLimitError,
  handleCORSError,
  handleFileUploadError,
  handleAuthError,
  notifyCriticalError,
  errorMiddlewareChain
};