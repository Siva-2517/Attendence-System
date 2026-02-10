const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');
const { jwt: jwtConfig } = require('../config/env');

// --- JWT token verification middleware ---
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.substring(7);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token format.'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(
        token,
        jwtConfig.secret
      );
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token has expired. Please login again.'
        });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token. Please login again.'
        });
      }
      return res.status(500).json({
        success: false,
        message: 'Authentication error',
        error: error.message
      });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists.'
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact admin.'
      });
    }

    req.user = {
      userId: decoded.userId,
      role: decoded.role
    };
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication error',
      error: error.message
    });
  }
};

// --- Optional authentication middleware ---
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

    const token = authHeader.substring(7);
    if (!token) return next();

    let decoded;
    try {
      decoded = jwt.verify(
        token,
        jwtConfig.secret
      );
    } catch (_) {
      return next();
    }

    const user = await User.findById(decoded.userId);
    if (user && user.isActive) {
      req.user = {
        userId: decoded.userId,
        role: decoded.role
      };
    }
    return next();
  } catch (_) {
    return next();
  }
};

// --- Ownership check middleware factory ---
const isOwner = (resourceUserIdField = 'userId') => {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized'
        });
      }
      const requestingUserId = req.user.userId;
      const resourceUserId =
        req.params[resourceUserIdField] ||
        req.body[resourceUserIdField];

      if (!resourceUserId) {
        return res.status(400).json({
          success: false,
          message: 'Resource user ID not provided'
        });
      }
      if (req.user.role === 'admin') return next();

      if (requestingUserId !== resourceUserId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only access your own resources.'
        });
      }
      next();
    } catch (error) {
      console.error('Owner check error:', error);
      res.status(500).json({
        success: false,
        message: 'Error checking resource ownership',
        error: error.message
      });
    }
  };
};

// --- Rate limiting middleware ---
const requestCounts = new Map();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15min
const MAX_REQUESTS = 100;

const rateLimit = (req, res, next) => {
  try {
    const identifier = req.user?.userId || req.ip;
    const now = Date.now();
    let userRequests = requestCounts.get(identifier) || [];

    userRequests = userRequests.filter(
      timestamp => now - timestamp < RATE_LIMIT_WINDOW
    );
    if (userRequests.length >= MAX_REQUESTS) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((RATE_LIMIT_WINDOW - (now - userRequests[0])) / 1000)
      });
    }

    userRequests.push(now);
    requestCounts.set(identifier, userRequests);
    next();
  } catch (error) {
    console.error('Rate limit error:', error);
    next();
  }
};

// --- API Key authentication middleware ---
const verifyApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];
    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: 'API key required'
      });
    }

    const user = await User.findOne({ apiKey, isActive: true });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid API key'
      });
    }

    req.user = {
      userId: user._id,
      role: user.role
    };
    next();
  } catch (error) {
    console.error('API key verification error:', error);
    res.status(500).json({
      success: false,
      message: 'API key verification failed',
      error: error.message
    });
  }
};

// --- Session validation middleware ---
const validateSession = async (req, res, next) => {
  try {
    const sessionId =
      req.body?.sessionId || req.params?.sessionId;
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID required'
      });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }
    if (session.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Session is not active'
      });
    }
    if (session.endTime && new Date() > session.endTime) {
      return res.status(400).json({
        success: false,
        message: 'Session has expired'
      });
    }

    req.session = session;
    next();
  } catch (error) {
    console.error('Session validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Session validation failed',
      error: error.message
    });
  }
};

// --- Biometric verification middleware ---
const requireBiometricVerification = async (req, res, next) => {
  try {
    const { biometricVerified, biometricData, faceData } = req.body;
    if (!biometricVerified) {
      return res.status(403).json({
        success: false,
        message: 'Biometric verification required'
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    let verified = false;
    // Note: In production, use secure biometric checks, not simple string compare!
    if (biometricData && user.biometricData) {
      verified = biometricData === user.biometricData;
    } else if (faceData && user.faceData) {
      verified = faceData === user.faceData;
    }
    if (!verified) {
      return res.status(403).json({
        success: false,
        message: 'Biometric verification failed'
      });
    }

    next();
  } catch (error) {
    console.error('Biometric verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Biometric verification error',
      error: error.message
    });
  }
};

// --- Clean up old rate limit data periodically ---
setInterval(() => {
  const now = Date.now();
  for (const [identifier, requests] of requestCounts.entries()) {
    const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
    if (validRequests.length === 0) {
      requestCounts.delete(identifier);
    } else {
      requestCounts.set(identifier, validRequests);
    }
  }
}, RATE_LIMIT_WINDOW);

// --- Role authorization middleware factory ---
const authorize = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          userRole: req.user.role
        });
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({
        success: false,
        message: 'Authorization error',
        error: error.message
      });
    }
  };
};

// --- Export all middlewares ---
module.exports = {
  verifyToken,
  protect: verifyToken, // Alias for verifyToken
  authorize,
  optionalAuth,
  isOwner,
  rateLimit,
  verifyApiKey,
  validateSession,
  requireBiometricVerification
};