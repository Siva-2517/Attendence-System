const { Schema, model, Types } = require('mongoose');

const odRequestSchema = new Schema(
  {
    student: {
      type: Types.ObjectId,
      ref: 'User',
      required: true
    },
    date: {
      type: Date,
      required: [true, 'Date is required']
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      minlength: [10, 'Reason must be at least 10 characters']
    },
    description: {
      type: String,
      trim: true
    },
    documentUrl: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['Pending', 'Teacher Approved', 'Approved', 'Rejected'],
      default: 'Pending'
    },
    teacherApproved: {
      type: Boolean,
      default: false
    },
    teacherApprovedBy: {
      type: Types.ObjectId,
      ref: 'User'
    },
    teacherApprovedAt: {
      type: Date
    },
    teacherComments: {
      type: String,
      trim: true
    },
    
    adminApproved: {
      type: Boolean,
      default: false
    },
    adminApprovedBy: {
      type: Types.ObjectId,
      ref: 'User'
    },
    adminApprovedAt: {
      type: Date
    },
    adminComments: {
      type: String,
      trim: true
    },
    reviewedBy: {
      type: Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: {
      type: Date
    },
    reviewComments: {
      type: String,
      trim: true
    },
    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Compound and single-field indexes to optimize common queries
odRequestSchema.index({ student: 1, date: -1 });
odRequestSchema.index({ status: 1 });
odRequestSchema.index({ date: 1 });

// Validator: OD date cannot be in the past
odRequestSchema.pre('save', function (next) {
  if (this.isNew) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const odDate = new Date(this.date);
    odDate.setHours(0, 0, 0, 0);
    if (odDate < today) {
      return next(new Error('OD date cannot be in the past'));
    }
  }
  next();
});

module.exports = model('ODRequest', odRequestSchema);