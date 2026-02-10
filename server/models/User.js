const { Schema, model, Types } = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    lowercase: true,
    trim: true,
    match: [
      /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/,
      'Please provide a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    required: [true, 'Please specify user role']
  },
  phone: {
    type: String,
    trim: true,
    match: [/^[0-9+\-\s()]*$/, 'Please provide a valid phone number']
  },
  profileImage: {
    type: String,
    default: ''
  },

  // Student specific fields
  rollNumber: {
    type: String,
    uppercase: true,
    trim: true
  },
  class: {
    type: String,
    trim: true
  },
  section: {
    type: String,
    uppercase: true,
    trim: true
  },
  year: {
    type: String,
    trim: true
  },
  department: {
    type: String,
    trim: true
  },

  // Teacher specific fields
  employeeId: {
    type: String,
    uppercase: true,
    trim: true
  },
  subjects: [{
    type: Types.ObjectId,
    ref: 'Subject'
  }],
  experience: {
    type: Number,
    default: 0,
    min: [0, 'Experience cannot be negative']
  },
  qualification: {
    type: String,
    trim: true
  },

  // Biometric data (stored encrypted in production)
  faceData: {
    type: String,
    select: false
  },
  fingerprintData: {
    type: String,
    select: false
  },
  biometricVerified: {
    type: Boolean,
    default: false
  },

  // Status and tracking
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Hash password before saving (only if modified)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Instance method: compare passwords
userSchema.methods.comparePassword = async function (plainPassword) {
  try {
    return await bcrypt.compare(plainPassword, this.password);
  } catch (err) {
    throw new Error('Password comparison failed');
  }
};

// Instance method: getProfileImage
userSchema.methods.getProfileImage = function () {
  if (this.profileImage && this.profileImage.startsWith('http')) {
    return this.profileImage;
  }
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(this.name)}`;
};

// Virtual for formatted user data (removes sensitive info)
userSchema.virtual('formattedData').get(function () {
  const data = {
    _id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    phone: this.phone,
    profileImage: this.getProfileImage(),
    isActive: this.isActive,
    biometricVerified: this.biometricVerified,
    lastLogin: this.lastLogin,
    createdAt: this.createdAt
  };

  if (this.role === 'student') {
    data.rollNumber = this.rollNumber;
    data.class = this.class;
    data.section = this.section;
    data.year = this.year;
    data.department = this.department;
  } else if (this.role === 'teacher') {
    data.employeeId = this.employeeId;
    data.department = this.department;
    data.experience = this.experience;
    data.qualification = this.qualification;
    data.subjects = this.subjects;
  }

  return data;
});

// Optimized indexes for query performance
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ rollNumber: 1 }, { unique: true, sparse: true });
userSchema.index({ employeeId: 1 }, { unique: true, sparse: true });
userSchema.index({ isActive: 1 });
userSchema.index({ department: 1 });

// Static method to find a user by email (case-insensitive)
userSchema.statics.findByEmail = function (email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method to find all active users by role
userSchema.statics.findActiveByRole = function (role) {
  return this.find({ role, isActive: true });
};

// Static method: user statistics by role
userSchema.statics.getUserStats = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        active: { $sum: { $cond: ['$isActive', 1, 0] } }
      }
    }
  ]);
  return {
    total: stats.reduce((sum, s) => sum + s.count, 0),
    byRole: stats.reduce((obj, s) => {
      obj[s._id] = { count: s.count, active: s.active };
      return obj;
    }, {})
  };
};

module.exports = model('User', userSchema);