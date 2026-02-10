import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  BookOpen,
  Users,
  QrCode,
  BarChart3,
  Calendar,
  Monitor,
  Wifi,
  WifiOff,
  LogOut,
  ArrowLeft,
  Clock,
  UserCheck,
  Download,
  Mail, // Optionally for OD Requests
  Check,
  X,
} from 'lucide-react';
import QRCodeGenerator from './QRCodeGenerator';
import AttendanceAnalytics from './AttendanceAnalytics';
import { teacherService, authService } from '../../services/apiService';

// Remove mock data, use real API.

const TeacherDashboard = () => {
  const [user, setUser] = useState(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        return parsed || {
          _id: 'unknown',
          id: 'unknown',
          name: 'Teacher',
          email: '',
          profileImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher',
          department: 'N/A',
          subjects: []
        };
      } catch (e) {
        return {
          _id: 'unknown',
          id: 'unknown',
          name: 'Teacher',
          email: '',
          profileImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher',
          department: 'N/A',
          subjects: []
        };
      }
    }
    return {
      _id: 'unknown',
      id: 'unknown',
      name: 'Teacher',
      email: '',
      profileImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher',
      department: 'N/A',
      subjects: []
    };
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [classMode, setClassMode] = useState('offline');
  const [showProfile, setShowProfile] = useState(false);

  const [currentSession, setCurrentSession] = useState(null);

  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({
    totalSubjects: 0,
    totalStudents: 0,
    avgAttendance: 0,
    classesToday: 0,
  });
  const [error, setError] = useState(null);

  // OD Requests state
  const [odRequests, setODRequests] = useState([]);
  const [odLoading, setODLoading] = useState(false);
  const [odActionLoading, setODActionLoading] = useState({}); // keyed by request id

  // Util: get display value with fallback for dropdown fields
  const getDisplayValue = (field, fallback = '-') => {
    if (Array.isArray(field)) return field.length ? field.join(', ') : fallback;
    if (typeof field === "string" && field.trim().length === 0) return fallback;
    if (typeof field === "undefined" || field === null) return fallback;
    return field;
  };

  // Fetch user, subjects, students, stats
  useEffect(() => {
    let isMounted = true;
    // Get subjects
    const fetchSubjects = async () => {
      try {
        const data = await teacherService.getSubjects();
        if (isMounted) setSubjects(Array.isArray(data) ? data : (data.subjects || []));
      } catch (e) {
        if (isMounted) setSubjects([]);
      }
    };
    // Get dashboard stats
    const fetchDashboardStats = async () => {
      try {
        const data = await teacherService.getDashboard();
        if (isMounted)
          setDashboardStats({
            totalSubjects: data?.totalSubjects ?? 0,
            totalStudents: data?.totalStudents ?? 0,
            avgAttendance: data?.avgAttendance ?? 0,
            classesToday: data?.classesToday ?? 0,
          });
      } catch (e) {
        if (isMounted) setDashboardStats({
          totalSubjects: 0,
          totalStudents: 0,
          avgAttendance: 0,
          classesToday: 0
        });
      }
    };
    fetchSubjects();
    fetchDashboardStats();
    return () => { isMounted = false; };
  }, []);

  // Fetch students for active subject/session
  useEffect(() => {
    let isMounted = true;
    if (currentSession && currentSession.subjectCode) {
      (async () => {
        try {
          const data = await teacherService.getClassStudents(currentSession.subjectCode);
          if (isMounted) setStudents(Array.isArray(data) ? data : (data.students || []));
        } catch (e) {
          if (isMounted) setStudents([]);
        }
      })();
    }
    return () => { isMounted = false; };
  }, [currentSession]);

  // Fetch OD requests when OD tab is active
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'od') {
      setODLoading(true);
      teacherService.getODRequests && teacherService.getODRequests()
        .then(data => {
          if (isMounted) setODRequests(Array.isArray(data) ? data : (data.data || []));
        })
        .catch(() => {
          if (isMounted) setODRequests([]);
        })
        .finally(() => setODLoading(false));
    }
    return () => { isMounted = false; };
  }, [activeTab]);

  // Start class session
  const handleStartClass = async (subjectCode, type) => {
    try {
      const subject = subjects.find((s) => s.code === subjectCode);
      if (!subject) return;
      const userId = user._id || user.id;
      const data = await teacherService.startSession(userId, subjectCode, subject.name, type);
      const session = {
        id: data.id || data.sessionId || Math.random().toString(36).substr(2, 9),
        subjectCode,
        subjectName: subject.name,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString(),
        type,
        status: 'active'
      };
      setCurrentSession(session);
    } catch (e) {
      setError('Failed to start class session.');
    }
  };

  // End session
  const handleEndSession = () => {
    setCurrentSession(null);
  };

  // Approve OD Request
  const handleODAction = async (requestId, action) => {
    setODActionLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      await teacherService.respondToODRequest(requestId, action); // e.g., 'approve' or 'reject'
      setODRequests(reqs =>
        reqs.map(r => r._id === requestId ? { ...r, status: action === 'approve' ? 'approved' : 'rejected' } : r)
      );
    } catch (e) {
      setError('Failed to update OD request.');
    } finally {
      setODActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  // Navigation logout handler
  const onLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  // UI: Dashboard
  const renderDashboard = () => (
    <div className="space-y-6">
      {/* ... UNCHANGED as above ... */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* ... Dashboard Cards ... */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Subjects</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats?.totalSubjects ?? 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats?.totalStudents ?? 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <BarChart3 className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Avg Attendance</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats?.avgAttendance ?? 0}%</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Classes Today</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardStats?.classesToday ?? 0}</p>
            </div>
          </div>
        </div>
      </div>
      {/* ...rest unchanged ... */}
      {/* Class Mode Toggle */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Class Mode</h3>
        <div className="flex gap-4">
          <button
            onClick={() => setClassMode('offline')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              classMode === 'offline'
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <WifiOff className="w-4 h-4" />
            Offline Mode
          </button>
          <button
            onClick={() => setClassMode('online')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              classMode === 'online'
                ? 'bg-green-100 text-green-700 border border-green-300'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Wifi className="w-4 h-4" />
            Online Mode
          </button>
        </div>
      </div>
      {/* Subjects */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Subjects</h3>
        <div className="grid gap-4">
          {subjects.length === 0 && (
            <div className="text-gray-400">No subjects found.</div>
          )}
          {subjects.map((subject) => (
            <div
              key={subject.code}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">{subject.name}</h4>
                  <p className="text-sm text-gray-600">
                    {subject.code}
                    {typeof subject.students === 'number'
                      ? ` • ${subject.students} students`
                      : ''}
                    {typeof subject.avgAttendance === 'number'
                      ? ` • ${subject.avgAttendance}% avg attendance`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleStartClass(subject.code, classMode)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Start Class
              </button>
            </div>
          ))}
        </div>
      </div>
      {/* Low Attendance Alerts */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Alerts</h3>
        <div className="space-y-3">
          {students.filter((student) => (student.attendance ?? 0) < 75).length === 0 && (
            <div className="text-gray-400">No low-attendance students.</div>
          )}
          {students
            .filter((student) => (student.attendance ?? 0) < 75)
            .map((student) => (
              <div
                key={student.id || student._id}
                className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg"
              >
                <div className="p-1 bg-red-100 rounded-full">
                  <UserCheck className="w-4 h-4 text-red-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-red-900">{getDisplayValue(student.name)}</p>
                  <p className="text-sm text-red-600">
                    Roll: {getDisplayValue(student.rollNumber)} • Attendance: {getDisplayValue(student.attendance, '0')}%
                  </p>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );

  // UI: Class Details (Student List)
  const renderClassDetails = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Student List
          {currentSession && currentSession.subjectName
            ? ` - ${getDisplayValue(currentSession.subjectName)}`
            : ''}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">Roll No</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Student Name</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Attendance %</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-gray-400">
                    No students found.
                  </td>
                </tr>
              )}
              {students.map((student) => (
                <tr
                  key={student.id || student._id || student.rollNumber}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="py-3 px-4">{getDisplayValue(student.rollNumber)}</td>
                  <td className="py-3 px-4 font-medium">{getDisplayValue(student.name)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        student.attendance >= 85
                          ? 'bg-green-100 text-green-800'
                          : student.attendance >= 75
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {getDisplayValue(student.attendance, '0')}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        student.attendance >= 75 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {student.attendance >= 75 ? 'Good' : 'Alert'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // OD Requests Tab UI
  const renderODRequests = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Mail className="w-5 h-5 text-blue-500" />
          OD Requests
        </h3>
        {odLoading ? (
          <div className="text-gray-500">Loading requests...</div>
        ) : odRequests.length === 0 ? (
          <div className="text-gray-400">No OD requests to review.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Student</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Roll No</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Subject</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Reason</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {odRequests.map((req) => (
                  <tr key={req._id || req.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">{getDisplayValue(req.studentName)}</td>
                    <td className="py-3 px-4">{getDisplayValue(req.rollNumber)}</td>
                    <td className="py-3 px-4">{getDisplayValue(req.subjectName)}</td>
                    <td className="py-3 px-4">{getDisplayValue(req.date)}</td>
                    <td className="py-3 px-4">{getDisplayValue(req.reason)}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${req.status === 'approved' ? 'bg-green-100 text-green-800' : req.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {req.status ? req.status.charAt(0).toUpperCase() + req.status.slice(1) : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {req.status === 'pending' || !req.status ? (
                        <div className="flex gap-2">
                          <button
                            className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1"
                            disabled={!!odActionLoading[req._id || req.id]}
                            onClick={() => handleODAction(req._id || req.id, 'approve')}
                          >
                            <Check className="w-4 h-4" /> Approve
                          </button>
                          <button
                            className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1"
                            disabled={!!odActionLoading[req._id || req.id]}
                            onClick={() => handleODAction(req._id || req.id, 'reject')}
                          >
                            <X className="w-4 h-4" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">No actions</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowProfile(!showProfile)}
                className="flex items-center gap-3 hover:bg-gray-100 rounded-lg p-2 transition-colors"
              >
                <img src={user.profileImage} alt={user.name} className="w-8 h-8 rounded-full" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">{getDisplayValue(user.name)}</p>
                  <p className="text-sm text-gray-600">Teacher</p>
                </div>
              </button>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'dashboard' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab('classes')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'classes' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Classes
                </button>
                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'analytics' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Analytics
                </button>
                {/* 4th Tab: OD Requests */}
                <button
                  onClick={() => setActiveTab('od')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'od' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  OD Requests
                </button>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center gap-2 text-gray-600 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Profile Dropdown */}
      {showProfile && (
        <div className="absolute top-16 left-4 bg-white rounded-lg shadow-lg border border-gray-200 p-6 z-50 min-w-80">
          <div className="flex items-center gap-4 mb-4">
            <img src={user.profileImage} alt={user.name} className="w-16 h-16 rounded-full" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{getDisplayValue(user.name)}</h3>
              <p className="text-sm text-gray-600">{getDisplayValue(user.email)}</p>
              <p className="text-sm text-blue-600 font-medium">
                Teacher{user.department ? ` • ${user.department}` : ""}
              </p>
            </div>
          </div>
          <div className="border-t border-gray-200 pt-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Employee ID</p>
                <p className="font-medium">
                  T{user.id ? String(user.id).toUpperCase() : 'UNKNOWN'}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Department</p>
                <p className="font-medium">{getDisplayValue(user.department)}</p>
              </div>
              <div>
                <p className="text-gray-600">Subjects</p>
                <p className="font-medium">{getDisplayValue(user.subjects)}</p>
              </div>
              <div>
                <p className="text-gray-600">Experience</p>
                <p className="font-medium">5 years</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowProfile(false)}
            className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Active Session */}
        {currentSession && (
          <div className="mb-6 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold">Active Class Session</h3>
                <p className="text-green-100">
                  {currentSession.subjectName} • {currentSession.type?.toUpperCase()} Mode
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm text-green-100">Started at</p>
                  <p className="font-medium">{currentSession.time}</p>
                </div>
                <button
                  onClick={handleEndSession}
                  className="bg-white/20 text-white px-4 py-2 rounded-lg hover:bg-white/30 transition-colors"
                >
                  End Session
                </button>
              </div>
            </div>
          </div>
        )}
        {/* QR Code Generator for Active Session */}
        {currentSession && currentSession.type === 'offline' && <QRCodeGenerator session={currentSession} />}
        {/* Content based on active tab */}
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'classes' && renderClassDetails()}
        {activeTab === 'analytics' && <AttendanceAnalytics />}
        {activeTab === 'od' && renderODRequests()}
        {error && (
          <div className="rounded-md bg-red-50 text-red-800 px-3 py-2 mt-6 mb-2 border border-red-200 text-sm flex items-center gap-2">
            {error}
          </div>
        )}
      </main>
    </div>
  );
};

export default TeacherDashboard;
