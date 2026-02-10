const { Schema, model, Types } = require('mongoose');

const timetablePeriodSchema = new Schema(
  {
    period: { type: Number, required: true },
    subject: { type: Types.ObjectId, ref: 'Subject', required: true },
    teacher: { type: Types.ObjectId, ref: 'User', required: true },
    startTime: { type: String, trim: true },
    endTime: { type: String, trim: true },
    room: { type: String, trim: true }
  },
  { _id: false }
);

const timetableDaySchema = new Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      required: true
    },
    periods: { type: [timetablePeriodSchema], default: [] }
  },
  { _id: false }
);

// ---------- Class Schema ----------
const classSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      trim: true,
      maxlength: [100, 'Class name cannot exceed 100 characters']
    },
    code: {
      type: String,
      uppercase: true,
      trim: true
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true
    },
    year: {
      type: String,
      required: [true, 'Year is required'],
      trim: true
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      uppercase: true,
      trim: true
    },
    semester: {
      type: Number,
      min: [1, 'Semester must be at least 1'],
      max: [8, 'Semester cannot exceed 8']
    },
    academicYear: {
      type: String,
      trim: true
    },
    students: [{ type: Types.ObjectId, ref: 'User' }],
    subjects: [{ type: Types.ObjectId, ref: 'Subject' }],
    classTeacher: { type: Types.ObjectId, ref: 'User' },

    // ---------- Default timetable for all days ----------
    timetable: {
      type: [timetableDaySchema],
      default: function () {
        const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
        return days.map(day => ({ day, periods: [] }));
      }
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

// ---------- Pre-save Hook ----------
classSchema.pre('save', function(next) {
  if (!this.code) {
    const deptCode = this.department.substring(0, 3).toUpperCase();
    this.code = `${deptCode}-${this.year}-${this.section}`.toUpperCase();
  }
  next();
});

// ---------- Indexes ----------
classSchema.index({ code: 1 }, { unique: true });
classSchema.index({ department: 1, year: 1, section: 1 });
classSchema.index({ department: 1 });
classSchema.index({ year: 1 });
classSchema.index({ isActive: 1 });
classSchema.index({ classTeacher: 1 });

// ---------- Virtuals ----------
classSchema.virtual('studentCount').get(function() {
  return Array.isArray(this.students) ? this.students.length : 0;
});
classSchema.virtual('subjectCount').get(function() {
  return Array.isArray(this.subjects) ? this.subjects.length : 0;
});

// ---------- Static Methods ----------
classSchema.statics.findByDepartment = function(department) {
  return this.find({ department, isActive: true })
    .populate('students', 'name rollNumber email')
    .populate('subjects', 'code name')
    .populate('classTeacher', 'name email phone');
};

classSchema.statics.findByYear = function(year) {
  return this.find({ year, isActive: true })
    .populate('students', 'name rollNumber')
    .populate('classTeacher', 'name email');
};

classSchema.statics.findByClassTeacher = function(teacherId) {
  return this.findOne({ classTeacher: teacherId, isActive: true })
    .populate('students', 'name rollNumber email')
    .populate('subjects', 'code name');
};

classSchema.statics.getClassStats = function() {
  return this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$department',
        totalClasses: { $sum: 1 },
        totalStudents: { $sum: { $size: '$students' } },
        avgStudentsPerClass: { $avg: { $size: '$students' } }
      }
    },
    { $sort: { totalClasses: -1 } }
  ]);
};

// ---------- Instance Methods ----------
classSchema.methods.addStudent = async function(studentId) {
  if (!this.students.map(String).includes(String(studentId))) {
    this.students.push(studentId);
    await this.save();
  }
  return this;
};

classSchema.methods.removeStudent = async function(studentId) {
  this.students = this.students.filter(id => id.toString() !== studentId.toString());
  await this.save();
  return this;
};

classSchema.methods.addSubject = async function(subjectId) {
  if (!this.subjects.map(String).includes(String(subjectId))) {
    this.subjects.push(subjectId);
    await this.save();
  }
  return this;
};

classSchema.methods.removeSubject = async function(subjectId) {
  this.subjects = this.subjects.filter(id => id.toString() !== subjectId.toString());
  await this.save();
  return this;
};

classSchema.methods.setClassTeacher = async function(teacherId) {
  this.classTeacher = teacherId;
  await this.save();
  return this;
};

// Update timetable entry
classSchema.methods.updateTimetable = async function(day, periods) {
  const dayIndex = this.timetable.findIndex(t => t.day === day);
  if (dayIndex > -1) {
    this.timetable[dayIndex].periods = periods;
  } else {
    this.timetable.push({ day, periods });
  }
  await this.save();
  return this;
};

module.exports = model('Class', classSchema);
