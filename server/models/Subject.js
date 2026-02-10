const mongoose = require('mongoose');
const { Schema, Types } = mongoose;

const subjectSchema = new Schema(
  {
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      uppercase: true,
      trim: true,
      maxlength: [20, 'Subject code cannot exceed 20 characters']
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [200, 'Subject name cannot exceed 200 characters']
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: [1, 'Semester must be at least 1'],
      max: [8, 'Semester cannot exceed 8']
    },
    credits: {
      type: Number,
      default: 3,
      min: [0, 'Credits cannot be negative'],
      max: [10, 'Credits cannot exceed 10']
    },
    teachers: [
      {
        type: Types.ObjectId,
        ref: 'User'
      }
    ],
    classes: [
      {
        type: Types.ObjectId,
        ref: 'Class'
      }
    ],
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    syllabus: {
      type: String,
      trim: true
    },
    totalHours: {
      type: Number,
      default: 45,
      min: [0, 'Total hours cannot be negative']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for performance
subjectSchema.index({ code: 1 }, { unique: true });
subjectSchema.index({ department: 1 });
subjectSchema.index({ semester: 1 });
subjectSchema.index({ isActive: 1 });
subjectSchema.index({ department: 1, semester: 1 });

// Virtual for teacher count
subjectSchema.virtual('teacherCount').get(function () {
  return Array.isArray(this.teachers) ? this.teachers.length : 0;
});

// Virtual for class count
subjectSchema.virtual('classCount').get(function () {
  return Array.isArray(this.classes) ? this.classes.length : 0;
});

// Static method to find subjects by department
subjectSchema.statics.findByDepartment = function (department) {
  return this.find({
    department,
    isActive: true
  }).populate('teachers', 'name email');
};

// Static method to find subjects by semester
subjectSchema.statics.findBySemester = function (semester) {
  return this.find({
    semester,
    isActive: true
  }).populate('teachers', 'name email');
};

// Static method to find subjects taught by a teacher
subjectSchema.statics.findByTeacher = function (teacherId) {
  return this.find({
    teachers: teacherId,
    isActive: true
  });
};

// Static method to get subject statistics
subjectSchema.statics.getSubjectStats = function () {
  return this.aggregate([
    {
      $group: {
        _id: '$department',
        totalSubjects: { $sum: 1 },
        activeSubjects: { $sum: { $cond: ['$isActive', 1, 0] } },
        totalCredits: { $sum: '$credits' },
        avgCredits: { $avg: '$credits' }
      }
    },
    { $sort: { totalSubjects: -1 } }
  ]);
};

// Method to add teacher to subject
subjectSchema.methods.addTeacher = async function (teacherId) {
  const idStr = String(teacherId);
  if (!this.teachers.map(String).includes(idStr)) {
    this.teachers.push(teacherId);
    await this.save();
  }
  return this;
};

// Method to remove teacher from subject
subjectSchema.methods.removeTeacher = async function (teacherId) {
  const idStr = String(teacherId);
  this.teachers = this.teachers.filter(
    id => id.toString() !== idStr
  );
  await this.save();
  return this;
};

// Method to add class to subject
subjectSchema.methods.addClass = async function (classId) {
  const idStr = String(classId);
  if (!this.classes.map(String).includes(idStr)) {
    this.classes.push(classId);
    await this.save();
  }
  return this;
};

// Method to remove class from subject
subjectSchema.methods.removeClass = async function (classId) {
  const idStr = String(classId);
  this.classes = this.classes.filter(
    id => id.toString() !== idStr
  );
  await this.save();
  return this;
};

module.exports = mongoose.model('Subject', subjectSchema);