const multer = require('multer');
const path = require('path');
const { upload: uploadConfig } = require('../config/env.js');
const { AppError } = require('./error.middleware'); // Ensure custom error class is used

// Multer storage configuration
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadConfig.uploadPath);
  },
  filename(req, file, cb) {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(
      null,
      `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`
    );
  }
});

// Accept only image files
const fileFilter = (req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new AppError('Only image files are allowed!', 400), false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: uploadConfig.maxFileSize || 5 * 1024 * 1024, // 5MB default
  },
  fileFilter
});

module.exports = upload;