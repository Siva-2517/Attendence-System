import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Calendar,
  Clock,
  QrCode,
  Video,
  Sun,
  Moon,
  LogOut,
  BookOpen,
  CheckCircle,
  XCircle,
  Camera,
  Fingerprint,
  AlertTriangle,
  Play,
  TrendingUp,
  TrendingDown,
  FileText,
  Bell,
  RefreshCw,
  Download,
  Loader
} from 'lucide-react';
import { studentService, authService } from '../../services/apiService';

// Placeholder stub, replace with your real QRScanner component!
const QRScanner = ({ onClose, onScan, darkMode, studentId, sessionId }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl max-w-md w-full p-6`}>
      <h3 className="text-xl font-bold mb-4">QR Scanner</h3>
      <div className="aspect-square bg-gray-200 rounded-lg mb-4 flex items-center justify-center">
        <QrCode className="w-16 h-16 text-gray-400" />
      </div>
      <button
        onClick={() => {
          // Simulate a QR code scan for demo/testing, remove this in production!
          if (onScan) onScan('FAKE_QR_CODE');
          onClose();
        }}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg mb-2"
      >
        Simulate QR Scan
      </button>
      <button onClick={onClose} className="w-full px-4 py-2 bg-gray-200 rounded-lg">Close</button>
    </div>
  </div>
);

// Inline simple version for testing (replace with actual import)
const OnlinePollSystem = ({ session, onAttendanceUpdate }) => (
  <div className="bg-white rounded-xl p-6">
    <h3 className="text-xl font-bold mb-4">Online Class - {session.subjectName}</h3>
    <p className="text-gray-600 mb-4">Session ID: {session.id}</p>
    <button
      onClick={() => onAttendanceUpdate(1)}
      className="px-4 py-2 bg-green-600 text-white rounded-lg">
      Mark Attendance
    </button>
  </div>
);

// Using studentService from apiService.js which handles authentication and proper endpoints

const StudentDashboard = () => {
  // Get user from localStorage
  const [user] = useState(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        return parsed || {
          _id: 'unknown',
          name: 'Student',
          rollNumber: 'N/A',
          email: '',
          class: '',
          profileImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'
        };
      } catch (e) {
        console.error('Error parsing user:', e);
        return {
          _id: 'unknown',
          name: 'Student',
          rollNumber: 'N/A',
          email: '',
          class: '',
          profileImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'
        };
      }
    }
    return {
      _id: 'unknown',
      name: 'Student',
      rollNumber: 'N/A',
      email: '',
      class: '',
      profileImage: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'
    };
  });

  const onLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  // UI and data states
  const [darkMode, setDarkMode] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [attendanceMode, setAttendanceMode] = useState('offline');
  const [showOnlinePoll, setShowOnlinePoll] = useState(false);
  const [showODForm, setShowODForm] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [biometricType, setBiometricType] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Data
  const [subjects, setSubjects] = useState([]);
  const [todayClasses, setTodayClasses] = useState([]);
  const [odRequests, setODRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // OD Form
  const [odDate, setODDate] = useState('');
  const [odReason, setODReason] = useState('');
  const [odDescription, setODDescription] = useState('');
  const [odDocument, setODDocument] = useState(null);
  const [submittingOD, setSubmittingOD] = useState(false);

  // Notification
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Prevent concurrent loads
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [odReqLoading, setODReqLoading] = useState(false);

  // Dashboard data loader
  // Dashboard data loader
const loadDashboardData = useCallback(async () => {
  if (dashboardLoading) return;
  setDashboardLoading(true);
  setLoading(true);
  setError(null);

  try {
    console.log('Loading dashboard data...');
    const data = await studentService.getDashboard();
    console.log('Dashboard data loaded:', data);

    // Make sure dashboard exists
    const dashboard = data.dashboard || {};

    // Subjects - format attendance stats
    const formattedSubjects = (dashboard.subjects || dashboard.attendanceStats || []).map(subject => ({
      code: subject.code || subject.subjectCode,
      name: subject.name || subject.subjectName,
      attendedClasses: subject.attendedClasses || 0,
      totalClasses: subject.totalClasses || 0,
      percentage: parseFloat(subject.percentage || 0)
    }));
    setSubjects(formattedSubjects);

    // Today classes - format the data properly
    const formattedTodayClasses = (dashboard.todayClasses || []).map(classItem => ({
      _id: classItem._id || classItem.subjectId,
      code: classItem.code || classItem.subjectCode,
      name: classItem.name || classItem.subjectName,
      time: classItem.time || `${classItem.startTime || ''} - ${classItem.endTime || ''}`,
      teacher: classItem.teacher || 'TBA',
      room: classItem.room || 'TBA',
      status: classItem.status || 'scheduled',
      attended: classItem.attended || false,
      sessionId: classItem.sessionId || null,
      type: classItem.type || 'offline',
      period: classItem.period || null
    }));
    setTodayClasses(formattedTodayClasses);

    // Notifications based on subjects
    generateNotifications(dashboard.subjects || []);

  } catch (err) {
    console.error('Error loading dashboard:', err);
    setError(
      err.message || 'Failed to load dashboard data. Please try refreshing.'
    );
  } finally {
    setLoading(false);
    setDashboardLoading(false);
  }
}, [user?._id]);


  // OD requests loader
  const loadODRequests = useCallback(async () => {
    if (odReqLoading) return;
    setODReqLoading(true);
    try {
      console.log('Loading OD requests...');
      const data = await studentService.getODRequests();
      console.log('OD requests loaded:', data);
      // Handle different response formats
      const requests = data.odRequests || data.requests || data.data?.odRequests || [];
      setODRequests(Array.isArray(requests) ? requests : []);
    } catch (err) {
      console.error('Error loading OD requests:', err);
      // Don't show error if it's a token expiration (will redirect to login)
      if (err.message && err.message.includes('expired')) {
        // Token expired - interceptor will handle redirect
        return;
      }
      // For other errors, silently fail (OD requests are not critical)
      // Don't clear existing requests on error
      console.warn('Could not reload OD requests, keeping existing list');
    } finally {
      setODReqLoading(false);
    }
  }, [user?._id]);

  // Notifications
  const generateNotifications = subjectsData => {
    const newNotifications = [];
    subjectsData.forEach(subject => {
      const percentage = parseFloat(subject.percentage);
      if (percentage < 75) {
        newNotifications.push({
          id: `low-${subject.code}`,
          type: 'warning',
          title: `Low Attendance Alert: ${subject.code}`,
          message: `Your attendance in ${subject.name} is ${percentage}%. Minimum required is 75%.`,
          time: 'Now'
        });
      } else if (percentage < 80) {
        newNotifications.push({
          id: `warning-${subject.code}`,
          type: 'info',
          title: `Attendance Warning: ${subject.code}`,
          message: `Your attendance in ${subject.name} is ${percentage}%. Try to improve it.`,
          time: 'Now'
        });
      }
    });
    setNotifications(newNotifications);
  };

  // Data load on mount/user change
  useEffect(() => {
    if (user?._id) {
      loadDashboardData();
      loadODRequests();

      const verified = sessionStorage.getItem(`biometric_${user?._id}`);
      if (verified === 'true') setBiometricVerified(true);
    }
  }, [user?._id, loadDashboardData, loadODRequests]);

  // Dark mode pref
  useEffect(() => {
    const savedMode = sessionStorage.getItem('darkMode');
    if (savedMode === 'true') setDarkMode(true);
  }, []);
  useEffect(() => {
    sessionStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  // Refresh: reload both in parallel, show spinner for at least 500ms
  const refreshData = async () => {
    setRefreshing(true);
    setError(null);
    await Promise.all([loadDashboardData(), loadODRequests()]);
    setTimeout(() => setRefreshing(false), 500);
  };

  // Biometric
  const handleBiometricVerification = async method => {
    setBiometricType(method);
    setShowBiometricModal(true);
    setIsVerifying(true);
    try {
      // Simulate a short delay
      await new Promise(res => setTimeout(res, 2000));
      const mockBiometricData = `${method}-${user._id}-${Date.now()}`;
      await studentService.submitBiometric(user._id, method, mockBiometricData);
      setBiometricVerified(true);
      sessionStorage.setItem(`biometric_${user._id}`, 'true');
      setShowBiometricModal(false);
      alert(`${method === 'face' ? 'Face' : 'Fingerprint'} verification successful!`);
    } catch (err) {
      console.error('Biometric verification error:', err);
      alert(
        err.message ||
          'Biometric verification failed. Please try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  // QR Scan action
  const handleQRScan = sessionId => {
    if (!biometricVerified) {
      alert('Please complete biometric verification first!');
      setShowBiometricModal(true);
      return;
    }
    setActiveSession({ id: sessionId });
    setShowQRScanner(true);
  };

  // Handle QRScan scanner result
  const handleQRScanSuccess = async qrCode => {
    if (!activeSession || !activeSession.id) {
      alert('Failed to determine current session');
      return;
    }
    try {
      await studentService.markAttendanceQR(user._id, qrCode, activeSession.id);
      alert('Attendance marked successfully via QR code!');
      setShowQRScanner(false);
      await refreshData();
    } catch (err) {
      console.error('QR attendance error:', err);
      alert(err.message || 'Failed to mark attendance. QR code may be expired.');
    }
  };

  // Join online
  const handleJoinOnlineClass = classItem => {
    if (!biometricVerified) {
      alert('Please complete biometric verification first!');
      setShowBiometricModal(true);
      return;
    }
    const session = {
      id: Math.random().toString(36).substr(2, 9),
      subjectCode: classItem.code,
      subjectName: classItem.name,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString(),
      type: 'online',
      status: 'active'
    };
    setActiveSession(session);
    setShowOnlinePoll(true);
  };

  // OD submission
  const handleSubmitODRequest = async e => {
    e.preventDefault();
    if (!odDate || !odReason) {
      alert('Please fill all required fields');
      return;
    }
    setSubmittingOD(true);
    try {
      let documentFile = odDocument;
      const response = await studentService.submitODRequest({
        date: odDate,
        reason: odReason,
        description: odDescription,
        documentUrl: documentFile
      });
      
      // Clear form
      setODDate('');
      setODReason('');
      setODDescription('');
      setODDocument(null);
      setShowODForm(false);
      
      // Reload OD requests to show the new one
      await loadODRequests();
      
      // Show success message
      alert(response.message || 'OD request submitted successfully! Waiting for teacher approval.');
    } catch (err) {
      console.error('OD submission error:', err);
      // Check if the error is just about notifications but request was created
      const errorMsg = err.message || 'Failed to submit OD request. Please try again.';
      alert(errorMsg);
      
      // Try to reload OD requests anyway in case it was created
      try {
        await loadODRequests();
      } catch (reloadErr) {
        console.error('Error reloading OD requests:', reloadErr);
      }
    } finally {
      setSubmittingOD(false);
    }
  };

  const getAttendanceColor = percentage => {
    if (percentage >= 85) return 'text-green-600';
    if (percentage >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getAttendanceBgColor = percentage => {
    if (percentage >= 85) return 'bg-green-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const bgClass = darkMode ? 'bg-gray-900' : 'bg-gray-50';
  const cardClass = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const textClass = darkMode ? 'text-gray-100' : 'text-gray-900';
  const textSecondaryClass = darkMode ? 'text-gray-300' : 'text-gray-600';
  const hoverClass = darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50';

  // Online poll system (attendance for online)
  if (showOnlinePoll && activeSession) {
    return (
      <div className={`min-h-screen ${bgClass} transition-colors duration-300`}>
        <nav className={`${cardClass} shadow-sm border-b`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-3">
                <img src={user.profileImage || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'} alt={user.name} className="w-8 h-8 rounded-full" />
                <div>
                  <p className={`font-medium ${textClass}`}>{user.name}</p>
                  <p className={`text-sm ${textSecondaryClass}`}>{activeSession.subjectName}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowOnlinePoll(false);
                  setActiveSession(null);
                }}
                className={`px-4 py-2 rounded-lg ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'} hover:bg-gray-200 transition-colors`}
              >
                Leave Class
              </button>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <OnlinePollSystem
            session={activeSession}
            onAttendanceUpdate={async att => {
              if (att > 0) {
                alert('Attendance marked successfully!');
                await refreshData();
              }
              setShowOnlinePoll(false);
              setActiveSession(null);
            }}
          />
        </main>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`min-h-screen ${bgClass} flex items-center justify-center`}>
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className={textClass}>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen ${bgClass} flex items-center justify-center`}>
        <div className="text-center max-w-md">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className={`text-xl font-bold ${textClass} mb-2`}>Failed to Load Dashboard</h2>
          <p className={`${textSecondaryClass} mb-6`}>{error}</p>
          <button
            onClick={refreshData}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${bgClass} transition-colors duration-300`}>
      <nav className={`${cardClass} shadow-sm border-b sticky top-0 z-40`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className={`flex items-center gap-3 ${hoverClass} rounded-lg p-2 transition-colors relative`}
            >
              <img src={user.profileImage || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'} alt={user.name} className="w-8 h-8 rounded-full ring-2 ring-blue-500" />
              <div className="text-left hidden sm:block">
                <p className={`font-medium ${textClass}`}>{user.name}</p>
                <p className={`text-sm ${textSecondaryClass}`}>{user.rollNumber}</p>
              </div>
            </button>

            <div className="flex items-center gap-4">
              <button
                onClick={refreshData}
                disabled={refreshing}
                className={`p-2 rounded-lg ${hoverClass} transition-colors ${refreshing ? 'animate-spin' : ''}`}
              >
                <RefreshCw className="w-5 h-5" />
              </button>

              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 rounded-lg ${hoverClass} transition-colors relative`}
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </button>

              <div className={`flex items-center gap-1 ${darkMode ? 'bg-gray-700' : 'bg-gray-100'} rounded-lg p-1`}>
                <button
                  onClick={() => setAttendanceMode('offline')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    attendanceMode === 'offline'
                      ? `${darkMode ? 'bg-gray-600 text-blue-400' : 'bg-white text-blue-600'} shadow-sm`
                      : `${textSecondaryClass} hover:${textClass}`
                  }`}
                >
                  Offline
                </button>
                <button
                  onClick={() => setAttendanceMode('online')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    attendanceMode === 'online'
                      ? `${darkMode ? 'bg-gray-600 text-blue-400' : 'bg-white text-blue-600'} shadow-sm`
                      : `${textSecondaryClass} hover:${textClass}`
                  }`}
                >
                  Online
                </button>
              </div>

              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2 rounded-lg ${darkMode ? 'bg-gray-700 text-yellow-400' : 'bg-gray-100 text-gray-600'} hover:bg-gray-200 ${darkMode ? 'hover:bg-gray-600' : ''} transition-colors`}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <button
                onClick={onLogout}
                className={`flex items-center gap-2 ${textSecondaryClass} hover:text-red-500 transition-colors`}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {showProfile && (
        <div className={`absolute top-16 left-4 ${cardClass} rounded-lg shadow-xl border p-6 z-50 min-w-80`}>
          <div className="flex items-center gap-4 mb-4">
            <img src={user.profileImage || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'} alt={user.name} className="w-16 h-16 rounded-full" />
            <div>
              <h3 className={`text-lg font-semibold ${textClass}`}>{user.name}</h3>
              <p className={`text-sm ${textSecondaryClass}`}>{user.email}</p>
              <p className="text-sm text-blue-500 font-medium">Student • {user.class}</p>
            </div>
          </div>
          <div className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'} pt-4`}>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className={textSecondaryClass}>Roll Number</p>
                <p className={`font-medium ${textClass}`}>{user.rollNumber}</p>
              </div>
              <div>
                <p className={textSecondaryClass}>Class</p>
                <p className={`font-medium ${textClass}`}>{user.class}</p>
              </div>
              <div>
                <p className={textSecondaryClass}>Department</p>
                <p className={`font-medium ${textClass}`}>Computer Science</p>
              </div>
              <div>
                <p className={textSecondaryClass}>Year</p>
                <p className={`font-medium ${textClass}`}>Third Year</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowProfile(false)}
            className={`absolute top-2 right-2 ${textSecondaryClass} hover:${textClass}`}
          >
            ×
          </button>
        </div>
      )}

      {showNotifications && (
        <div className={`absolute top-16 right-4 ${cardClass} rounded-lg shadow-xl border p-4 z-50 w-80 max-h-96 overflow-y-auto`}>
          <h3 className={`text-lg font-semibold ${textClass} mb-3`}>Notifications</h3>
          {notifications.length === 0 ? (
            <p className={textSecondaryClass}>No notifications</p>
          ) : (
            <div className="space-y-2">
              {notifications.map(notif => (
                <div key={notif.id} className={`p-3 rounded-lg ${
                  notif.type === 'warning' ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
                }`}>
                  <p className={`font-medium text-sm ${notif.type === 'warning' ? 'text-red-900' : 'text-blue-900'}`}>
                    {notif.title}
                  </p>
                  <p className={`text-xs ${notif.type === 'warning' ? 'text-red-600' : 'text-blue-600'} mt-1`}>
                    {notif.message}
                  </p>
                </div>
              ))}
            </div>
          )}
          <button
            onClick={() => setShowNotifications(false)}
            className={`absolute top-2 right-2 ${textSecondaryClass} hover:${textClass}`}
          >
            ×
          </button>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {!biometricVerified && (
          <div className={`mb-6 ${cardClass} rounded-xl p-6 shadow-sm border`}>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
              <h3 className={`text-lg font-semibold ${textClass}`}>Biometric Verification Required</h3>
            </div>
            <p className={`${textSecondaryClass} mb-4`}>
              Please complete biometric verification before marking attendance.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => handleBiometricVerification('face')}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Camera className="w-4 h-4" />
                Face Recognition
              </button>
              <button
                onClick={() => handleBiometricVerification('fingerprint')}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                <Fingerprint className="w-4 h-4" />
                Fingerprint
              </button>
            </div>
          </div>
        )}

        <div className={`mb-6 ${cardClass} rounded-xl p-6 shadow-sm border`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-lg font-semibold ${textClass} flex items-center gap-2`}>
              <Calendar className="w-5 h-5" />
              Today's Classes
            </h3>
            <span className={`text-sm ${textSecondaryClass} px-3 py-1 rounded-full ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>

          {todayClasses.length === 0 ? (
            <div className="text-center py-8">
              <Clock className={`w-12 h-12 ${textSecondaryClass} mx-auto mb-3`} />
              <p className={textSecondaryClass}>No classes scheduled for today</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {todayClasses.map((classItem, index) => (
                <div key={index} className={`flex items-center justify-between p-4 ${darkMode ? 'bg-gray-700' : 'bg-gray-50'} rounded-lg`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 ${darkMode ? 'bg-gray-600' : 'bg-white'} rounded-lg`}>
                      <BookOpen className={`w-5 h-5 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                    </div>
                    <div>
                      <h4 className={`font-medium ${textClass}`}>{classItem.code || 'N/A'}</h4>
                      <p className={`text-sm ${textSecondaryClass}`}>{classItem.name || 'Subject'}</p>
                      {classItem.time && (
                        <p className={`text-sm ${textSecondaryClass} flex items-center gap-1`}>
                          <Clock className="w-3 h-3" />
                          {classItem.time}
                        </p>
                      )}
                      {classItem.room && classItem.room !== 'TBA' && (
                        <p className={`text-xs ${textSecondaryClass}`}>Room: {classItem.room}</p>
                      )}
                      {classItem.teacher && (
                        <p className={`text-xs ${textSecondaryClass}`}>Teacher: {classItem.teacher}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {classItem.status === 'completed' && (
                      <div className="flex items-center gap-2">
                        {classItem.attended ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                        <span className={`text-sm ${classItem.attended ? 'text-green-600' : 'text-red-600'}`}>
                          {classItem.attended ? 'Present' : 'Absent'}
                        </span>
                      </div>
                    )}
                    {classItem.status === 'active' && (
                      <div className="flex gap-2">
                        {classItem.type === 'online' || attendanceMode === 'online' ? (
                          <button
                            onClick={() => handleJoinOnlineClass(classItem)}
                            className="flex items-center gap-2 bg-green-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-green-700 transition-colors"
                          >
                            <Play className="w-4 h-4" />
                            Join Live
                          </button>
                        ) : (
                          <button
                            onClick={() => handleQRScan(classItem.sessionId || classItem._id)}
                            className="flex items-center gap-2 bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700 transition-colors"
                          >
                            <QrCode className="w-4 h-4" />
                            Scan QR
                          </button>
                        )}
                      </div>
                    )}
                    {classItem.status === 'scheduled' && (
                      <span className={`text-sm px-2 py-1 rounded-full ${darkMode ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-600'}`}>
                        Scheduled
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardClass} rounded-xl p-6 shadow-sm border mb-6`}>
          <h3 className={`text-lg font-semibold ${textClass} mb-4 flex items-center gap-2`}>
            <BookOpen className="w-5 h-5" />
            Attendance Overview
          </h3>

          {subjects.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen className={`w-12 h-12 ${textSecondaryClass} mx-auto mb-3`} />
              <p className={textSecondaryClass}>No subjects found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map(subject => {
                const percentage = parseFloat(subject.percentage);
                const isLowAttendance = percentage < 75;
                return (
                  <div
                    key={subject.code}
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      isLowAttendance
                        ? `border-red-200 ${darkMode ? 'bg-red-900/20' : 'bg-red-50'}`
                        : `${darkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-200 bg-white'}`
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className={`font-semibold ${textClass}`}>{subject.code}</h4>
                      {isLowAttendance && <AlertTriangle className="w-4 h-4 text-red-500" />}
                    </div>
                    <p className={`text-sm ${textSecondaryClass} mb-3`}>{subject.name}</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className={textSecondaryClass}>Attended</span>
                        <span className={textClass}>
                          {subject.attendedClasses}/{subject.totalClasses}
                        </span>
                      </div>
                      <div className={`w-full h-2 rounded-full ${darkMode ? 'bg-gray-600' : 'bg-gray-200'}`}>
                        <div
                          className={`h-2 rounded-full transition-all ${getAttendanceBgColor(percentage)}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className={`text-lg font-bold ${getAttendanceColor(percentage)}`}>
                          {percentage}%
                        </span>
                        {isLowAttendance && <span className="text-xs text-red-600 font-medium">LOW</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`${cardClass} rounded-xl p-6 shadow-sm border mb-6`}>
          <div className="flex justify-between items-center mb-4">
            <h3 className={`text-lg font-semibold ${textClass}`}>OD Requests</h3>
            <button
              onClick={() => setShowODForm(!showODForm)}
              className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              Submit New OD
            </button>
          </div>

          {showODForm && (
            <form onSubmit={handleSubmitODRequest} className="space-y-4 mb-4 p-4 bg-blue-50 rounded-lg">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={odDate}
                  onChange={e => setODDate(e.target.value)}
                  className="border rounded-lg px-3 py-2 w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason for OD *</label>
                <textarea
                  placeholder="Enter reason for on-duty request"
                  value={odReason}
                  onChange={e => setODReason(e.target.value)}
                  className="border rounded-lg px-3 py-2 w-full"
                  rows="2"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                <textarea
                  placeholder="Additional details about the OD request"
                  value={odDescription}
                  onChange={e => setODDescription(e.target.value)}
                  className="border rounded-lg px-3 py-2 w-full"
                  rows="2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Upload Document (Optional)</label>
                <input
                  type="file"
                  onChange={e => setODDocument(e.target.files?.[0] || null)}
                  className="w-full text-sm"
                  accept=".pdf,.jpg,.jpeg,.png"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={submittingOD}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {submittingOD ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader className="w-4 h-4 animate-spin" />
                      Submitting...
                    </span>
                  ) : (
                    'Submit OD Request'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowODForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {odRequests.length === 0 ? (
              <p className={textSecondaryClass}>No OD requests submitted yet.</p>
            ) : (
              odRequests.map(od => (
                <div
                  key={od._id || od.id}
                  className={`p-3 border rounded-lg flex justify-between items-center ${
                    darkMode ? 'border-gray-600' : 'border-gray-200'
                  }`}
                >
                  <div>
                    <p className={`font-medium ${textClass}`}>
                      {new Date(od.date).toLocaleDateString()}
                    </p>
                    <p className={`text-sm ${textSecondaryClass}`}>{od.reason}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        od.status === 'Approved'
                          ? 'bg-green-100 text-green-800'
                          : od.status === 'Rejected'
                          ? 'bg-red-100 text-red-800'
                          : od.status === 'Teacher Approved'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {od.status}
                    </span>
                    {od.status === 'Teacher Approved' && (
                      <span className="text-xs text-blue-600">Waiting for Admin</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {showQRScanner && (
        <QRScanner
          onClose={() => setShowQRScanner(false)}
          onScan={handleQRScanSuccess}
          darkMode={darkMode}
          studentId={user._id}
          sessionId={activeSession && activeSession.id}
        />
      )}

      {showBiometricModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${cardClass} rounded-xl max-w-md w-full p-6`}>
            <h3 className={`text-xl font-bold ${textClass} mb-4`}>
              {biometricType === 'face'
                ? 'Face Recognition'
                : 'Fingerprint Verification'}
            </h3>
            <div className="text-center py-8">
              {isVerifying ? (
                <>
                  <Loader className="w-16 h-16 animate-spin text-blue-600 mx-auto mb-4" />
                  <p className={textClass}>Verifying your {biometricType === 'face' ? 'face' : 'fingerprint'}...</p>
                  <p className={`text-sm ${textSecondaryClass} mt-2`}>Please wait</p>
                </>
              ) : (
                <>
                  {biometricType === 'face' ? (
                    <Camera className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                  ) : (
                    <Fingerprint className="w-16 h-16 text-green-600 mx-auto mb-4" />
                  )}
                  <p className={textClass}>Position your {biometricType === 'face' ? 'face' : 'finger'}</p>
                  <p className={`text-sm ${textSecondaryClass} mt-2`}>
                    {biometricType === 'face'
                      ? 'Look at the camera'
                      : 'Place your finger on the scanner'}
                  </p>
                </>
              )}
            </div>
            {!isVerifying && (
              <button
                onClick={() => setShowBiometricModal(false)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;