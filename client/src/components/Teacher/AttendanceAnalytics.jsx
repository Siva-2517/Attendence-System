import React, { useState, useEffect } from 'react';

// SVG Icon Components (replacing lucide-react)
const BarChart3 = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const TrendingUp = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);

const Users = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const Calendar = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const Download = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const Filter = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
  </svg>
);

const Eye = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const FileText = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const PieChart = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
  </svg>
);

const RefreshCw = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const Search = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const X = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ChevronDown = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const AlertCircle = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const CheckCircle = () => (
  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const AttendanceAnalytics = () => {
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [viewType, setViewType] = useState('chart');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [showFilters, setShowFilters] = useState(true);
  const [errorLoading, setErrorLoading] = useState(false);

  useEffect(() => {
    loadAnalyticsData();
    // eslint-disable-next-line
  }, []);

  // Fix: robust data fetching with error/empty detection and async guards.
  const loadAnalyticsData = async () => {
    setLoading(true);
    setErrorLoading(false);
    try {
      // Fetch all required data from storage
      const [studentsResult, attendanceResult, classesResult, subjectsResult] = await Promise.all([
        window.storage.get('students'),
        window.storage.get('attendance-records'),
        window.storage.get('classes'),
        window.storage.get('subjects')
      ]);

      // Defensive nulls and parse:
      let students = [];
      let attendance = [];
      let classes = [];
      let subjects = [];
      try { students = studentsResult && studentsResult.value ? JSON.parse(studentsResult.value) : []; } catch {}
      try { attendance = attendanceResult && attendanceResult.value ? JSON.parse(attendanceResult.value) : []; } catch {}
      try { classes = classesResult && classesResult.value ? JSON.parse(classesResult.value) : []; } catch {}
      try { subjects = subjectsResult && subjectsResult.value ? JSON.parse(subjectsResult.value) : []; } catch {}

      // Avoid crashing if any are not arrays
      if (!Array.isArray(students)) students = [];
      if (!Array.isArray(attendance)) attendance = [];
      if (!Array.isArray(classes)) classes = [];
      if (!Array.isArray(subjects)) subjects = [];

      if (students.length === 0 && attendance.length === 0) {
        setAnalyticsData(null);
        setFilteredStudents([]);
        setErrorLoading(true);
        setLoading(false);
        return;
      }

      // Process real data from database
      const processedData = processRealData(students, attendance, classes, subjects);
      setAnalyticsData(processedData);
      setFilteredStudents(processedData.students);
      setErrorLoading(false);
    } catch (error) {
      setAnalyticsData(null);
      setFilteredStudents([]);
      setErrorLoading(true);
      setTimeout(() => setErrorLoading(false), 5000);
    }
    setLoading(false);
  };

  const processRealData = (students, attendance, classes, subjects) => {
    // Return empty structure if no data
    if (!students.length || !attendance.length) {
      return {
        overall: {
          totalClasses: 0,
          totalStudents: 0,
          averageAttendance: 0,
          lowAttendanceCount: 0,
        },
        classes: Array.isArray(classes) ? classes.map(c => c.name || c.code || c) : [],
        subjects: Array.isArray(subjects) ? subjects.map(s => ({
          code: s.code,
          name: s.name,
          attendance: 0,
          classes: 0,
          students: 0,
        })) : [],
        monthly: [],
        students: [],
      };
    }

    // Process each student's attendance
    const processedStudents = students.map(student => {
      const studentAttendance = attendance.filter(a =>
        a.studentId === student.id || a.rollNumber === student.rollNumber
      );
      const totalClasses = studentAttendance.length;
      const presentClasses = studentAttendance.filter(a =>
        a.status === 'present' || a.status === 'Present'
      ).length;
      const percentage = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 0;

      return {
        name: student.name,
        rollNumber: student.rollNumber,
        class: student.class || student.className,
        overallAttendance: percentage,
        subjects: calculateSubjectWiseAttendance(student.id || student.rollNumber, attendance, subjects),
        totalPresent: presentClasses,
        totalClasses: totalClasses,
      };
    });

    return {
      overall: calculateOverallStats(processedStudents, classes),
      classes: [...new Set(students.map(s => s.class || s.className))].filter(Boolean),
      subjects: calculateSubjectStats(attendance, subjects),
      monthly: calculateMonthlyStats(attendance),
      students: processedStudents.sort((a, b) => b.overallAttendance - a.overallAttendance),
    };
  };

  const calculateSubjectWiseAttendance = (studentId, attendance, subjects) => {
    const subjectAttendance = {};

    if (!subjects || !subjects.length) return subjectAttendance;

    subjects.forEach(subject => {
      if (!subject) return;
      const subjectCode = subject.code || subject.subjectCode;
      if (!subjectCode) return;
      const subjectRecords = attendance.filter(a =>
        (a.studentId === studentId || a.rollNumber === studentId) &&
        (a.subjectCode === subjectCode || a.subject === subjectCode)
      );
      const total = subjectRecords.length;
      const present = subjectRecords.filter(a =>
        a.status === 'present' || a.status === 'Present'
      ).length;
      subjectAttendance[subjectCode] = total > 0 ? Math.round((present / total) * 100) : 0;
    });
    return subjectAttendance;
  };

  const calculateOverallStats = (students, classes) => {
    const totalStudents = students.length;
    const avgAttendance = totalStudents > 0 ? students.reduce((sum, s) => sum + s.overallAttendance, 0) / totalStudents : 0;
    const lowAttendance = students.filter(s => s.overallAttendance < 75).length;
    const uniqueClasses = Array.isArray(classes) && classes.length > 0
      ? classes.length
      : new Set(students.map(s => s.class)).size;

    return {
      totalClasses: uniqueClasses,
      totalStudents,
      averageAttendance: Math.round(avgAttendance * 10) / 10,
      lowAttendanceCount: lowAttendance,
    };
  };

  const calculateSubjectStats = (attendance, subjects) => {
    if (!subjects || !subjects.length) return [];

    return subjects.map(subject => {
      if (!subject) return null;
      const subjectCode = subject.code || subject.subjectCode;
      if (!subjectCode) return null;
      const subjectRecords = attendance.filter(a =>
        a.subjectCode === subjectCode || a.subject === subjectCode
      );
      const total = subjectRecords.length;
      const present = subjectRecords.filter(a =>
        a.status === 'present' || a.status === 'Present'
      ).length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      return {
        code: subjectCode,
        name: subject.name || subject.subjectName || subjectCode,
        attendance: percentage,
        classes: total,
        students: new Set(subjectRecords.map(r => r.studentId || r.rollNumber)).size,
      };
    }).filter(Boolean);
  };

  const calculateMonthlyStats = (attendance) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = {};

    if (!attendance || !attendance.length) return [];

    attendance.forEach(record => {
      if (!record || !(record.date || record.timestamp)) return;
      let dateObj;
      try {
        dateObj = new Date(record.date || record.timestamp);
        if (isNaN(dateObj.getMonth())) return;
      } catch { return; }
      const monthKey = months[dateObj.getMonth()] || '';
      if (!monthKey) return;
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { total: 0, present: 0 };
      }
      monthlyData[monthKey].total++;
      if (record.status === 'present' || record.status === 'Present') {
        monthlyData[monthKey].present++;
      }
    });

    return months.map(month => ({
      month,
      attendance: monthlyData[month] ? Math.round((monthlyData[month].present / monthlyData[month].total) * 100) : 0,
      classes: monthlyData[month] ? monthlyData[month].total : 0,
    })).filter(m => m.classes > 0);
  };

  const applyFilters = () => {
    if (!analyticsData) return;

    let students = Array.isArray(analyticsData.students) ? [...analyticsData.students] : [];

    if (selectedClass !== 'all') {
      students = students.filter(s => s.class === selectedClass);
    }

    if (selectedSubject !== 'all') {
      students = students.filter(s => s.subjects && s.subjects[selectedSubject] !== undefined);
    }

    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      students = students.filter(s =>
        (s.name && s.name.toLowerCase().includes(query)) ||
        (s.rollNumber && s.rollNumber.toLowerCase().includes(query))
      );
    }

    setFilteredStudents(students);
  };

  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line
  }, [selectedClass, selectedSubject, searchQuery, analyticsData]);

  const handleExportPDF = () => {
    try {
      if (!analyticsData) throw new Error('No analytics data to export.');
      const content = `ATTENDANCE ANALYTICS REPORT
Generated: ${new Date().toLocaleDateString()}
Period: ${dateRange.from} to ${dateRange.to}

OVERALL STATISTICS
Total Classes: ${analyticsData.overall.totalClasses}
Total Students: ${analyticsData.overall.totalStudents}
Average Attendance: ${analyticsData.overall.averageAttendance}%
Low Attendance Count: ${analyticsData.overall.lowAttendanceCount}

STUDENT DETAILS
${filteredStudents.map((s, idx) => `${idx + 1}. ${s.name} (${s.rollNumber})
   Class: ${s.class}
   Overall: ${s.overallAttendance}%
   Subjects: ${Object.entries(s.subjects).map(([k, v]) => `${k}:${v}%`).join(', ')}`).join('\n')}`;

      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_analytics_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);

      alert('✅ Analytics exported successfully!');
    } catch (error) {
      alert('❌ Export failed: ' + (error && error.message ? error.message : error));
    }
  };

  const handleExportExcel = () => {
    try {
      if (!analyticsData) throw new Error('No analytics data to export.');
      const headers = ['Name', 'Roll No', 'Class', 'Overall %', ...Object.keys(filteredStudents[0]?.subjects || {})];
      const rows = filteredStudents.map(s => [
        s.name,
        s.rollNumber,
        s.class,
        s.overallAttendance,
        ...(s.subjects ? Object.values(s.subjects) : []),
      ]);
      const csv = [
        headers.join(','),
        ...rows.map(row => row.join(',')),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_analytics_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      alert('✅ Excel file exported successfully!');
    } catch (error) {
      alert('❌ Export failed: ' + (error && error.message ? error.message : error));
    }
  };

  const handlePowerBIView = () => {
    alert('🔗 PowerBI Integration\n\nTo connect:\n1. Configure your PowerBI dashboard URL\n2. Set up data source connections\n3. Link with your attendance database\n\nContact admin for setup assistance.');
  };

  // Chart renders safely for empty or null states
  const renderChart = () => {
    if (!analyticsData) return (
      <div className="text-center my-12">
        <div className="w-16 h-16 mx-auto mb-3 opacity-30"><AlertCircle /></div>
        <div className="text-gray-700 font-semibold text-lg">No Analytics Data Available</div>
      </div>
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">Monthly Attendance Trend</h4>
            <div className="text-xs text-gray-500">
              Last {(analyticsData.monthly && analyticsData.monthly.length > 0) ? analyticsData.monthly.length : 0} months
            </div>
          </div>
          {(analyticsData.monthly && analyticsData.monthly.length) ? (
            <div className="h-64 flex items-end justify-between gap-2">
              {analyticsData.monthly.map((month, idx) => (
                <div key={idx} className="flex flex-col items-center flex-1 group">
                  <div className="relative w-full">
                    <div
                      className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-md transition-all hover:from-blue-700 hover:to-blue-500 cursor-pointer"
                      style={{
                        height: `${(month.attendance / 100) * 200}px`,
                        minHeight: '20px'
                      }}
                      title={`${month.month}: ${month.attendance}% (${month.classes} classes)`}
                    ></div>
                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                      {month.attendance}%
                    </div>
                  </div>
                  <span className="text-xs text-gray-600 mt-2 font-medium">{month.month}</span>
                  <span className="text-xs text-gray-400">{month.classes}cls</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-14">No monthly attendance data found.</div>
          )}
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">Subject-wise Attendance</h4>
            <div className="text-xs text-gray-500">{(analyticsData.subjects && analyticsData.subjects.length) || 0} subjects</div>
          </div>
          <div className="space-y-4">
            {analyticsData.subjects && analyticsData.subjects.length > 0 ? analyticsData.subjects.map((subject, idx) => subject && (
              <div key={subject.code || idx} className="group">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <span className="font-medium text-gray-900">{subject.code}</span>
                    <span className="text-xs text-gray-500 ml-2">{subject.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-gray-900">{subject.attendance}%</span>
                    <div className="text-xs text-gray-500">{subject.students} students</div>
                  </div>
                </div>
                <div className="relative w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${
                      subject.attendance >= 85
                        ? 'bg-gradient-to-r from-green-500 to-green-600'
                        : subject.attendance >= 75
                        ? 'bg-gradient-to-r from-yellow-500 to-yellow-600'
                        : 'bg-gradient-to-r from-red-500 to-red-600'
                    }`}
                    style={{ width: `${subject.attendance}%` }}
                  ></div>
                </div>
              </div>
            )) : (
              <div className="py-12 text-center text-gray-400">No subject analytics found.</div>
            )}
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h4 className="text-lg font-semibold text-gray-900 mb-4">Attendance Distribution</h4>
          <div className="space-y-3">
            {[
              { label: 'Excellent (≥90%)', count: filteredStudents.filter(s => s.overallAttendance >= 90).length, color: 'bg-green-500' },
              { label: 'Good (75-89%)', count: filteredStudents.filter(s => s.overallAttendance >= 75 && s.overallAttendance < 90).length, color: 'bg-blue-500' },
              { label: 'Average (60-74%)', count: filteredStudents.filter(s => s.overallAttendance >= 60 && s.overallAttendance < 75).length, color: 'bg-yellow-500' },
              { label: 'Poor (<60%)', count: filteredStudents.filter(s => s.overallAttendance < 60).length, color: 'bg-red-500' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded ${item.color}`}></div>
                  <span className="text-sm text-gray-700">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-gray-900">{item.count}</span>
                  <span className="text-xs text-gray-500">
                    ({filteredStudents.length > 0 ? Math.round((item.count / filteredStudents.length) * 100) : 0}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h4 className="text-lg font-semibold text-gray-900 mb-4">🏆 Top Performers</h4>
          <div className="space-y-3">
            {filteredStudents && filteredStudents.length > 0 ? filteredStudents.slice(0, 5).map((student, idx) => (
              <div key={student.rollNumber || idx} className="flex items-center justify-between p-3 bg-gradient-to-r from-green-50 to-transparent rounded-lg border border-green-100">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-green-100 text-green-700 font-bold rounded-full">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{student.name}</div>
                    <div className="text-xs text-gray-500">{student.rollNumber}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-green-600">{student.overallAttendance}%</div>
                  <div className="text-xs text-gray-500">{student.class}</div>
                </div>
              </div>
            )) : (
              <div className="py-10 text-center text-gray-400">No top performer data.</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderTable = () => {
    if (!analyticsData) return (
      <div className="text-center py-12 text-gray-400">
        No analytics data available to display.
      </div>
    );

    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-gray-900">Student Attendance Details</h4>
            <div className="text-sm text-gray-500">{filteredStudents.length} students</div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">#</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Student</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Roll Number</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Class</th>
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Overall</th>
                {analyticsData.subjects.slice(0, 5).map(subj => (
                  <th key={subj.code} className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">
                    {subj.code}
                  </th>
                ))}
                <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student, idx) => (
                <tr key={student.rollNumber || idx} className="border-b border-gray-100 hover:bg-blue-50 transition-colors">
                  <td className="py-4 px-6 text-gray-600 font-medium">{idx + 1}</td>
                  <td className="py-4 px-6">
                    <div className="font-medium text-gray-900">{student.name}</div>
                    <div className="text-xs text-gray-500">
                      {student.totalPresent}/{student.totalClasses} classes
                    </div>
                  </td>
                  <td className="py-4 px-6 text-gray-600 font-mono text-sm">{student.rollNumber}</td>
                  <td className="py-4 px-6">
                    <span className="inline-flex px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {student.class}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex px-3 py-1.5 text-sm font-bold rounded-full ${
                        student.overallAttendance >= 90
                          ? 'bg-green-100 text-green-800'
                          : student.overallAttendance >= 75
                          ? 'bg-blue-100 text-blue-800'
                          : student.overallAttendance >= 60
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {student.overallAttendance}%
                    </span>
                  </td>
                  {analyticsData.subjects.slice(0, 5).map(subj => (
                    <td key={subj.code} className="py-4 px-6 text-gray-600 font-medium">
                      {(student.subjects && student.subjects[subj.code] !== undefined) ? `${student.subjects[subj.code]}%` : '-'}
                    </td>
                  ))}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      {student.overallAttendance >= 75 ? (
                        <>
                          <div className="w-4 h-4"><CheckCircle /></div>
                          <span className="text-xs font-semibold text-green-700">Good</span>
                        </>
                      ) : (
                        <>
                          <div className="w-4 h-4"><AlertCircle /></div>
                          <span className="text-xs font-semibold text-red-700">Alert</span>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredStudents.length === 0 && (
          <div className="text-center py-16 text-gray-500 bg-gray-50">
            <div className="w-16 h-16 mx-auto mb-4 opacity-30"><Users /></div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No Students Found</h3>
            <p className="text-sm text-gray-500">No students match the current filter criteria or no data is available.</p>
            <button
              onClick={() => {
                setSelectedClass('all');
                setSelectedSubject('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 text-blue-600 mx-auto mb-4 animate-spin"><RefreshCw /></div>
          <p className="text-gray-600">Loading analytics data...</p>
        </div>
      </div>
    );
  }

  if (errorLoading || !analyticsData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center bg-white rounded-xl p-12 shadow-lg max-w-md">
          <div className="w-16 h-16 text-red-600 mx-auto mb-4"><AlertCircle /></div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Data Available</h3>
          <p className="text-gray-600 mb-6">
            Unable to load analytics data. Please ensure attendance records are available and retry. If problem persists, contact your admin for assistance.
          </p>
          <button
            onClick={loadAnalyticsData}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-md hover:shadow-lg"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-8 h-8 text-blue-600"><BarChart3 /></div>
            Attendance Analytics
          </h2>
          <p className="text-sm text-gray-500 mt-1">Comprehensive attendance insights and reports</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadAnalyticsData}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            title="Refresh data"
          >
            <div className="w-4 h-4"><RefreshCw /></div>
            Refresh
          </button>
          <button
            onClick={() => setViewType(viewType === 'chart' ? 'table' : 'chart')}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            {viewType === 'chart' ? <div className="w-4 h-4"><FileText /></div> : <div className="w-4 h-4"><BarChart3 /></div>}
            {viewType === 'chart' ? 'Table View' : 'Chart View'}
          </button>
          <button
            onClick={handlePowerBIView}
            className="flex items-center gap-2 bg-gradient-to-r from-yellow-600 to-orange-600 text-white px-4 py-2 rounded-lg hover:from-yellow-700 hover:to-orange-700 transition-colors shadow-md"
          >
            <div className="w-4 h-4"><Eye /></div>
            PowerBI
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-5 h-5 text-blue-600"><Filter /></div>
            Filters
          </h3>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            {showFilters ? 'Hide' : 'Show'}
            <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange((prev) => ({ ...prev, from: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange((prev) => ({ ...prev, to: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                <option value="all">All Classes</option>
                {analyticsData.classes.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                <option value="all">All Subjects</option>
                {analyticsData.subjects.map((subj) => (
                  <option key={subj.code} value={subj.code}>
                    {subj.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"><Search /></div>
                <input
                  type="text"
                  placeholder="Name or Roll No..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <div className="w-4 h-4"><X /></div>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 shadow-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Total Classes</p>
              <p className="text-3xl font-bold">{analyticsData.overall.totalClasses}</p>
              <p className="text-blue-100 text-xs mt-2">Across all departments</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <div className="w-8 h-8"><Calendar /></div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 shadow-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium mb-1">Total Students</p>
              <p className="text-3xl font-bold">{analyticsData.overall.totalStudents}</p>
              <p className="text-green-100 text-xs mt-2">Active enrollment</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <div className="w-8 h-8"><Users /></div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl p-6 shadow-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium mb-1">Average Attendance</p>
              <p className="text-3xl font-bold">{analyticsData.overall.averageAttendance}%</p>
              <p className="text-yellow-100 text-xs mt-2">Overall performance</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <div className="w-8 h-8"><TrendingUp /></div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 shadow-lg text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium mb-1">Low Attendance</p>
              <p className="text-3xl font-bold">{analyticsData.overall.lowAttendanceCount}</p>
              <p className="text-red-100 text-xs mt-2">Students below 75%</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <div className="w-8 h-8"><AlertCircle /></div>
            </div>
          </div>
        </div>
      </div>

      {viewType === 'chart' ? renderChart() : renderTable()}

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <div className="w-5 h-5 text-blue-600"><Download /></div>
          Export Analytics
        </h4>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white px-5 py-2.5 rounded-lg hover:from-red-700 hover:to-red-800 transition-all shadow-md hover:shadow-lg font-medium"
          >
            <div className="w-4 h-4"><Download /></div>
            Export as PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-green-700 text-white px-5 py-2.5 rounded-lg hover:from-green-700 hover:to-green-800 transition-all shadow-md hover:shadow-lg font-medium"
          >
            <div className="w-4 h-4"><Download /></div>
            Export as Excel
          </button>
          <button
            onClick={handlePowerBIView}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white px-5 py-2.5 rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all shadow-md hover:shadow-lg font-medium"
          >
            <div className="w-4 h-4"><PieChart /></div>
            View in PowerBI
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-4">
          💡 Tip: Use filters to customize your report before exporting. Exports include all filtered data.
        </p>
      </div>
    </div>
  );
};

export default AttendanceAnalytics;