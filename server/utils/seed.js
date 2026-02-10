/**
 * Database Seeder Script
 * Seeds the database with initial test data for development
 *
 * Usage (Node.js): node utils/seed.js
 */
const bcrypt = require('bcryptjs');

require('dotenv').config();
const mongoose = require('mongoose');
const { connectDatabase } = require('../config/database');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Session = require('../models/Session');
const Attendance = require('../models/Attendance');
const ODRequest = require('../models/ODRequest');

// ANSI color codes for console output
const COLORS = {
  white: '\x1b[37m',
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

async function hashUsers(users) {
  for (const user of users) {
    user.password = await bcrypt.hash(user.password, 10);
  }
  return users;
}


function log(message, color = 'reset') {
  console.log(`${COLORS[color] || COLORS.reset}${message}${COLORS.reset}`);
}

// --- Sample seed data ---

const adminData = {
  name: 'System Admin',
  email: 'admin@edu.ac.in',
  password: 'password123',
  role: 'admin',
  phone: '+91 9876543210',
  isActive: true,
  biometricVerified: true
};

const teachersData = [
  {
    name: 'Dr. Dharanya Vikram',
    email: 'dharanya@siet.ac.in',
    password: 'password123',
    role: 'teacher',
    phone: '+91 9876543211',
    employeeId: 'SIET001',
    department: 'Information Technology',
    experience: 8,
    qualification: 'Ph.D. in Computer Science',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Prof. Deepa',
    email: 'deepa@siet.ac.in',
    password: 'password123',
    role: 'teacher',
    phone: '+91 9876543212',
    employeeId: 'SIET002',
    department: 'Information Technology',
    experience: 12,
    qualification: 'M.Tech in CSE',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Dr. Nishmitha',
    email: 'nishmitha@siet.ac.in',
    password: 'password123',
    role: 'teacher',
    phone: '+91 9876543213',
    employeeId: 'SIET003',
    department: 'Information Technology',
    experience: 6,
    qualification: 'Ph.D. in Data Science',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Prof. Kiruba',
    email: 'kiruba@siet.ac.in',
    password: 'password123',
    role: 'teacher',
    phone: '+91 9876543214',
    employeeId: 'SIET004',
    department: 'Information Technology',
    experience: 10,
    qualification: 'M.Tech in Computer Networks',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Dr. Sathya',
    email: 'sathya@siet.ac.in',
    password: 'password123',
    role: 'teacher',
    phone: '+91 9876543215',
    employeeId: 'SIET005',
    department: 'Information Technology',
    experience: 9,
    qualification: 'Ph.D. in Software Engineering',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Prof. Hemamalini',
    email: 'hemamali@siet.ac.in',
    password: 'password123',
    role: 'teacher',
    phone: '+91 9876543216',
    employeeId: 'SIET006',
    department: 'Information Technology',
    experience: 7,
    qualification: 'M.Tech in Computer Science',
    isActive: true,
    biometricVerified: true
  }
];

const studentsData = [
  {
    name: 'Sivasurya P',
    email: 'sivasurya@srishakthi.ac.in',
    password: 'password123',
    role: 'student',
    phone: '+91 9876543221',
    rollNumber: '23IT134',
    department: 'Information Technology',
    class: 'III IT C',
    section: 'A',
    year: 'Third Year',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Sivakumar P',
    email: 'sivakumar@srishakthi.ac.in',
    password: 'password123',
    role: 'student',
    phone: '+91 9876543222',
    rollNumber: '23IT135',
    department: 'Information Technology',
    class: 'III IT C',
    section: 'A',
    year: 'Third Year',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Sivaselvan S',
    email: 'sivaselvan@srishakthi.ac.in',
    password: 'password123',
    role: 'student',
    phone: '+91 9876543223',
    rollNumber: '23IT136',
    department: 'Information Technology',
    class: 'III IT C',
    section: 'A',
    year: 'Third Year',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Sathish C',
    email: 'sathish@srishakthi.ac.in',
    password: 'password123',
    role: 'student',
    phone: '+91 9876543224',
    rollNumber: '23IT129',
    department: 'Information Technology',
    class: 'III IT C',
    section: 'A',
    year: 'Third Year',
    isActive: true,
    biometricVerified: true
  },
  {
    name: 'Vijay K',
    email: 'vijay@srishakthi.ac.in',
    password: 'password123',
    role: 'student',
    phone: '+91 9876543225',
    rollNumber: '23IT162',
    department: 'Information Technology',
    class: 'III IT C',
    section: 'A',
    year: 'Third Year',
    isActive: true,
    biometricVerified: true
  }
];

const subjectsData = [
  {
    code: 'CD',
    name: 'Computer Design',
    department: 'Information Technology',
    semester: 3,
    credits: 3,
    description: 'Computer Design and Architecture'
  },
  {
    code: 'CI',
    name: 'Computer Interface',
    department: 'Information Technology',
    semester: 3,
    credits: 3,
    description: 'Computer Interface and Interfacing'
  },
  {
    code: 'CN',
    name: 'Computer Networks',
    department: 'Information Technology',
    semester: 3,
    credits: 3,
    description: 'Fundamentals of computer networking'
  },
  {
    code: 'BIO',
    name: 'Biology',
    department: 'Information Technology',
    semester: 3,
    credits: 2,
    description: 'Biology for Engineers'
  },
  {
    code: 'EVS',
    name: 'Environmental Science',
    department: 'Information Technology',
    semester: 3,
    credits: 2,
    description: 'Environmental Science and Engineering'
  },
  {
    code: 'SE',
    name: 'Software Engineering',
    department: 'Information Technology',
    semester: 3,
    credits: 3,
    description: 'Software Engineering principles and practices'
  }
];

const classData = {
  name: 'III IT C',
  department: 'Information Technology',
  year: 'Third Year',
  section: 'A',
  isActive: true
};

/**
 * Clear all collections from the database.
 */
async function clearDatabase() {
  try {
    log('\n🗑️  Clearing existing data...', 'yellow');
    await User.deleteMany({});
    await Subject.deleteMany({});
    await Class.deleteMany({});
    await Session.deleteMany({});
    await Attendance.deleteMany({});
    await ODRequest.deleteMany({});
    log('✓ Database cleared successfully', 'green');
  } catch (error) {
    log(`✗ Error clearing database: ${error.message}`, 'red');
    throw error;
  }
}

/**
 * Seed the users collection: admin, teachers, and students.
 */
async function seedUsers() {
  try {
    log('\n👥 Seeding users...', 'cyan');

    // Admin (uses pre-save hook → OK)
    const admin = await User.create(adminData);
    log(`✓ Admin created: ${admin.email}`, 'green');

    // Teachers (manual hashing REQUIRED)
    const hashedTeachers = await hashUsers(teachersData);
    const teachers = await User.insertMany(hashedTeachers);
    log(`✓ ${teachers.length} teachers created`, 'green');

    // Students (manual hashing REQUIRED)
    const hashedStudents = await hashUsers(studentsData);
    const students = await User.insertMany(hashedStudents);
    log(`✓ ${students.length} students created`, 'green');

    return { admin, teachers, students };
  } catch (error) {
    log(`✗ Error seeding users: ${error.message}`, 'red');
    throw error;
  }
}


/**
 * Seed the subjects collection, assigning one teacher to each subject.
 */
async function seedSubjects(teachers) {
  try {
    log('\n📚 Seeding subjects...', 'cyan');
    
    // Map subject codes to teacher indices
    const subjectTeacherMap = {
      'CD': 0,   // Dr. Dharanya Vikram
      'CI': 1,   // Prof. Deepa
      'CN': 2,   // Dr. Nishmitha
      'BIO': 5,  // Prof. Anil Mehta
      'EVS': 3,  // Prof. Rajesh Kumar
      'SE': 4    // Dr. Priya Sharma
    };
    
    const subjectsWithTeachers = subjectsData.map((subject) => {
      const teacherIdx = subjectTeacherMap[subject.code] || 0;
      return {
        ...subject,
        teachers: [teachers[teacherIdx]._id]
      };
    });
    const subjects = await Subject.insertMany(subjectsWithTeachers);
    log(`✓ ${subjects.length} subjects created`, 'green');
    return subjects;
  } catch (error) {
    log(`✗ Error seeding subjects: ${error.message}`, 'red');
    throw error;
  }
}

/**
 * Seed the class collection with timetable.
 */
async function seedClass(students, subjects, teachers) {
  try {
    log('\n🏫 Seeding class...', 'cyan');
    
    // Create subject code to subject mapping
    const subjectMap = {};
    subjects.forEach(sub => {
      subjectMap[sub.code] = sub;
    });
    
    // Create subject code to teacher mapping (assign teachers to subjects)
    const subjectTeacherMap = {
      'CD': teachers[0]._id,   // Dr. Dharanya Vikram
      'CI': teachers[1]._id,    // Prof. Deepa
      'CN': teachers[2]._id,    // Dr. Nishmitha
      'BIO': teachers[5]._id,   // Prof. Anil Mehta
      'EVS': teachers[3]._id,   // Prof. Rajesh Kumar
      'SE': teachers[4]._id    // Dr. Priya Sharma
    };

    const periodTimes = [
      { period: 1, startTime: '08:30 AM', endTime: '09:15 AM' },
      { period: 2, startTime: '09:15 AM', endTime: '10:00 AM' },
      { period: 3, startTime: '10:00 AM', endTime: '10:45 AM' },
      // Break: 10:45 AM – 11:05 AM
      { period: 4, startTime: '11:05 AM', endTime: '11:50 AM' },
      { period: 5, startTime: '11:50 AM', endTime: '12:35 PM' },
      // Lunch: 12:35 PM – 1:20 PM
      { period: 6, startTime: '01:20 PM', endTime: '02:05 PM' },
      { period: 7, startTime: '02:05 PM', endTime: '02:50 PM' },
      // Break: 02:50 PM – 03:05 PM
      { period: 8, startTime: '03:05 PM', endTime: '03:45 PM' },
      { period: 9, startTime: '03:45 PM', endTime: '04:30 PM' }
    ];

    // Timetable structure based on the provided table and new timings
    const timetableData = [
      {
        day: 'Monday',
        periods: [
          { period: 1, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '08:30 AM', endTime: '09:15 AM', room: 'LAB-101' },
          { period: 2, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '09:15 AM', endTime: '10:00 AM', room: 'LAB-102' },
          { period: 3, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '10:00 AM', endTime: '10:45 AM', room: 'LAB-103' },
          // Break: 10:45 AM – 11:05 AM
          { period: 4, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '11:05 AM', endTime: '11:50 AM', room: 'A-201' },
          { period: 5, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '11:50 AM', endTime: '12:35 PM', room: 'A-202' },
          // Lunch: 12:35 PM – 1:20 PM
          { period: 6, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '01:20 PM', endTime: '02:05 PM', room: 'A-203' },
          { period: 7, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '02:05 PM', endTime: '02:50 PM', room: 'LAB-101' },
          // Break: 02:50 PM – 03:05 PM
          { period: 8, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '03:05 PM', endTime: '03:45 PM', room: 'LAB-102' },
          { period: 9, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '03:45 PM', endTime: '04:30 PM', room: 'LAB-103' }
        ]
      },
      {
        day: 'Tuesday',
        periods: [
          { period: 1, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '08:30 AM', endTime: '09:15 AM', room: 'LAB-102' },
          { period: 2, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '09:15 AM', endTime: '10:00 AM', room: 'LAB-103' },
          { period: 3, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '10:00 AM', endTime: '10:45 AM', room: 'A-201' },
          // Break: 10:45 AM – 11:05 AM
          { period: 4, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '11:05 AM', endTime: '11:50 AM', room: 'A-202' },
          { period: 5, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '11:50 AM', endTime: '12:35 PM', room: 'A-203' },
          // Lunch: 12:35 PM – 1:20 PM
          { period: 6, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '01:20 PM', endTime: '02:05 PM', room: 'LAB-101' },
          { period: 7, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '02:05 PM', endTime: '02:50 PM', room: 'LAB-102' },
          // Break: 02:50 PM – 03:05 PM
          { period: 8, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '03:05 PM', endTime: '03:45 PM', room: 'A-201' },
          { period: 9, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '03:45 PM', endTime: '04:30 PM', room: 'A-202' }
        ]
      },
      {
        day: 'Wednesday',
        periods: [
          { period: 1, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '08:30 AM', endTime: '09:15 AM', room: 'LAB-103' },
          { period: 2, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '09:15 AM', endTime: '10:00 AM', room: 'A-201' },
          { period: 3, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '10:00 AM', endTime: '10:45 AM', room: 'A-202' },
          // Break: 10:45 AM – 11:05 AM
          { period: 4, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '11:05 AM', endTime: '11:50 AM', room: 'A-203' },
          { period: 5, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '11:50 AM', endTime: '12:35 PM', room: 'LAB-101' },
          // Lunch: 12:35 PM – 1:20 PM
          { period: 6, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '01:20 PM', endTime: '02:05 PM', room: 'LAB-102' },
          { period: 7, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '02:05 PM', endTime: '02:50 PM', room: 'LAB-103' },
          // Break: 02:50 PM – 03:05 PM
          { period: 8, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '03:05 PM', endTime: '03:45 PM', room: 'A-203' },
          { period: 9, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '03:45 PM', endTime: '04:30 PM', room: 'A-201' }
        ]
      },
      {
        day: 'Thursday',
        periods: [
          { period: 1, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '08:30 AM', endTime: '09:15 AM', room: 'A-201' },
          { period: 2, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '09:15 AM', endTime: '10:00 AM', room: 'A-202' },
          { period: 3, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '10:00 AM', endTime: '10:45 AM', room: 'A-203' },
          // Break: 10:45 AM – 11:05 AM
          { period: 4, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '11:05 AM', endTime: '11:50 AM', room: 'LAB-101' },
          { period: 5, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '11:50 AM', endTime: '12:35 PM', room: 'LAB-102' },
          // Lunch: 12:35 PM – 1:20 PM
          { period: 6, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '01:20 PM', endTime: '02:05 PM', room: 'LAB-103' },
          { period: 7, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '02:05 PM', endTime: '02:50 PM', room: 'A-201' },
          // Break: 02:50 PM – 03:05 PM
          { period: 8, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '03:05 PM', endTime: '03:45 PM', room: 'A-202' },
          { period: 9, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '03:45 PM', endTime: '04:30 PM', room: 'LAB-101' }
        ]
      },
      {
        day: 'Friday',
        periods: [
          { period: 1, subject: subjectMap['EVS']._id, teacher: subjectTeacherMap['EVS'], startTime: '08:30 AM', endTime: '09:15 AM', room: 'A-202' },
          { period: 2, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '09:15 AM', endTime: '10:00 AM', room: 'A-203' },
          { period: 3, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '10:00 AM', endTime: '10:45 AM', room: 'LAB-101' },
          // Break: 10:45 AM – 11:05 AM
          { period: 4, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '11:05 AM', endTime: '11:50 AM', room: 'LAB-102' },
          { period: 5, subject: subjectMap['CN']._id, teacher: subjectTeacherMap['CN'], startTime: '11:50 AM', endTime: '12:35 PM', room: 'LAB-103' },
          // Lunch: 12:35 PM – 1:20 PM
          { period: 6, subject: subjectMap['BIO']._id, teacher: subjectTeacherMap['BIO'], startTime: '01:20 PM', endTime: '02:05 PM', room: 'A-201' },
          { period: 7, subject: subjectMap['SE']._id, teacher: subjectTeacherMap['SE'], startTime: '02:05 PM', endTime: '02:50 PM', room: 'A-203' },
          // Break: 02:50 PM – 03:05 PM
          { period: 8, subject: subjectMap['CD']._id, teacher: subjectTeacherMap['CD'], startTime: '03:05 PM', endTime: '03:45 PM', room: 'LAB-101' },
          { period: 9, subject: subjectMap['CI']._id, teacher: subjectTeacherMap['CI'], startTime: '03:45 PM', endTime: '04:30 PM', room: 'LAB-102' }
        ]
      }
    ];
    
    const classDoc = await Class.create({
      ...classData,
      students: students.map((s) => s._id),
      subjects: subjects.map((s) => s._id),
      classTeacher: teachers[0]._id,
      timetable: timetableData
    });
    
    // Link class to subjects
    for (const subject of subjects) {
      subject.classes.push(classDoc._id);
      await subject.save();
    }
    
    log(`✓ Class created: ${classDoc.name}`, 'green');
    log(`✓ Timetable created with ${timetableData.length} days and 9 periods per day`, 'green');
    return classDoc;
  } catch (error) {
    log(`✗ Error seeding class: ${error.message}`, 'red');
    throw error;
  }
}

/**
 * Seed sessions and related attendance for the given class/students.
 */
async function seedSessionsAndAttendance(teachers, subjects, classDoc, students) {
  try {
    log('\n📅 Seeding sessions and attendance...', 'cyan');
    const sessions = [];
    const attendanceRecords = [];

    // 16 days: past 15 days and today
    for (let i = 15; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(10, 0, 0, 0); // Start of the day, 10:00am

      // Two sessions per day
      for (let j = 0; j < 2; j++) {
        const subject = subjects[j % subjects.length];
        const teacher = teachers[j % teachers.length];

        const session = await Session.create({
          sessionId: `SES-${Date.now()}`,
          teacher: teacher._id,
          subject: subject._id,
          class: classDoc._id,
          type: Math.random() > 0.5 ? 'offline' : 'online',
          date: new Date(date),
          startTime: new Date(date.getTime() + j * 2 * 60 * 60 * 1000),
          endTime: new Date(date.getTime() + (j * 2 + 1) * 60 * 60 * 1000),
          status: 'completed',
          totalStudents: students.length
        });

        sessions.push(session);

        let presentCount = 0;
        for (const student of students) {
          const isPresent = Math.random() > 0.15; // 85% present prob.
          if (isPresent) {
            const attendance = await Attendance.create({
              student: student._id,
              session: session._id,
              subject: subject._id,
              class: classDoc._id,
              date: session.date,
              status: 'present',
              method: session.type === 'offline' ? 'qr-code' : 'online-poll',
              presencePercentage: session.type === 'online' ? (Math.floor(Math.random() * 15) + 85) : 100,
              pollsAnswered: session.type === 'online' ? 5 : 0,
              pollsCorrect: session.type === 'online' ? (Math.floor(Math.random() * 2) + 3) : 0
            });
            attendanceRecords.push(attendance);
            presentCount++;
          }
        }
        // Update session attendance stats if method available
        session.presentStudents = presentCount;
        session.absentStudents = students.length - presentCount;
        if (typeof session.calculateAttendance === 'function') {
          session.calculateAttendance();
        }
        await session.save();
      }
    }

    log(`✓ ${sessions.length} sessions created`, 'green');
    log(`✓ ${attendanceRecords.length} attendance records created`, 'green');
    return { sessions, attendanceRecords };
  } catch (error) {
    log(`✗ Error seeding sessions: ${error.message}`, 'red');
    throw error;
  }
}

/**
 * Seed On-Duty (OD) requests for students.
 */
async function seedODRequests(students) {
  try {
    log('\n📝 Seeding OD requests...', 'cyan');
    const odRequests = [];
    const reasons = ['routine checkup', 'dental treatment', 'eye examination'];
    for (let i = 0; i < 3; i++) {
      const student = students[i % students.length];
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i + 1);
      const request = await ODRequest.create({
        student: student._id,
        date: futureDate,
        reason: `Medical appointment for ${reasons[i]}`,
        description: 'Need to attend important medical appointment',
        status: i === 0 ? 'Pending' : i === 1 ? 'Approved' : 'Pending',
        reviewedBy: i === 1 ? students[0]._id : null,
        reviewedAt: i === 1 ? new Date() : null,
        reviewComments: i === 1 ? 'Approved for medical reasons' : null
      });
      odRequests.push(request);
    }
    log(`✓ ${odRequests.length} OD requests created`, 'green');
    return odRequests;
  } catch (error) {
    log(`✗ Error seeding OD requests: ${error.message}`, 'red');
    throw error;
  }
}

/**
 * Main seed routine: invoked from CLI (node utils/seed.js)
 */
async function seedDatabase() {
  try {
    log('\n═══════════════════════════════════════════', 'magenta');
    log('   DATABASE SEEDER - DEVELOPMENT DATA', 'magenta');
    log('═══════════════════════════════════════════\n', 'magenta');

    await connectDatabase();
    await clearDatabase();

    const { admin, teachers, students } = await seedUsers();
    const subjects = await seedSubjects(teachers);
    const classDoc = await seedClass(students, subjects, teachers);
    const { sessions, attendanceRecords } = await seedSessionsAndAttendance(teachers, subjects, classDoc, students);
    const odRequests = await seedODRequests(students);

    // Summary output
    log('\n═══════════════════════════════════════════', 'magenta');
    log('   SEEDING COMPLETED SUCCESSFULLY! 🎉', 'green');
    log('═══════════════════════════════════════════', 'magenta');
    log('\n📊 Summary:', 'cyan');
    log(`   • Admin: 1`, 'blue');
    log(`   • Teachers: ${teachers.length}`, 'blue');
    log(`   • Students: ${students.length}`, 'blue');
    log(`   • Subjects: ${subjects.length}`, 'blue');
    log(`   • Classes: 1`, 'blue');
    log(`   • Sessions: ${sessions.length}`, 'blue');
    log(`   • Attendance Records: ${attendanceRecords.length}`, 'blue');
    log(`   • OD Requests: ${odRequests.length}`, 'blue');
    log('\n🔐 Test Credentials:', 'cyan');
    log(`\n   Admin:`, 'yellow');
    log(`   Email: admin@edu.ac.in`, 'white');
    log(`   Password: password123`, 'white');
    log(`\n   Teacher:`, 'yellow');
    log(`   Email: dharanya@siet.ac.in`, 'white');
    log(`   Password: password123`, 'white');
    log(`\n   Student:`, 'yellow');
    log(`   Email: sivasurya@srishakthi.ac.in`, 'white');
    log(`   Password: password123`, 'white');
    log('\n═══════════════════════════════════════════\n', 'magenta');

    await mongoose.connection.close();
    log('✓ Database connection closed\n', 'green');

    process.exit(0);
  } catch (error) {
    log(`\n✗ Seeding failed: ${error.message}`, 'red');
    log(error.stack, 'red');
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Only execute if run directly via CLI
if (require.main === module) {
  seedDatabase();
}

// For programmatic/manual use/testing
module.exports = {
  clearDatabase,
  seedUsers,
  seedSubjects,
  seedClass,
  seedSessionsAndAttendance,
  seedODRequests,
  seedDatabase
};