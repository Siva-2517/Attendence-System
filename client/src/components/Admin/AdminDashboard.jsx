import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  GraduationCap,
  BarChart3,
  Settings,
  LogOut,
  Search,
  Edit,
  Trash2,
  Plus,
  Camera,
  Fingerprint,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { authService, adminService } from '../../services/apiService';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showProfile, setShowProfile] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserType, setNewUserType] = useState('student');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    rollNumber: '',
    class: '',
    department: '',
    employeeId: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Get user from localStorage
  const [user] = useState(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        console.error('Error parsing user:', e);
        return null;
      }
    }
    return null;
  });

  const onLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  // === Dashboard Stats State ===
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalSubjects: 0,
    totalClasses: 0,
    lowAttendanceCount: 0,
    avgAttendance: 0,
    activeClasses: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState(null);

  // === Students State ===
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState(null);

  // === Teachers State ===
  const [teachers, setTeachers] = useState([]);
  const [teachersLoading, setTeachersLoading] = useState(false);
  const [teachersError, setTeachersError] = useState(null);

  // === OD requests state ===
  const [odRequests, setOdRequests] = useState([]);
  const [odLoading, setOdLoading] = useState(false);
  const [odError, setOdError] = useState(null);

  // === Fetch Dashboard Stats ===
  useEffect(() => {
    if (activeTab === 'dashboard') {
      setStatsLoading(true);
      setStatsError(null);
      adminService.getStats()
        .then((response) => {
          if (response.success && response.data?.stats) {
            setStats({
              totalStudents: response.data.stats.totalStudents || 0,
              totalTeachers: response.data.stats.totalTeachers || 0,
              totalSubjects: response.data.stats.totalSubjects || 0,
              totalClasses: response.data.stats.totalClasses || 0,
              lowAttendanceCount: response.data.stats.lowAttendanceCount || 0,
              avgAttendance: response.data.stats.avgAttendance || 0,
              activeClasses: response.data.stats.activeClasses || 0,
            });
          }
          setStatsLoading(false);
        })
        .catch((err) => {
          setStatsError('Failed to fetch dashboard statistics');
          setStatsLoading(false);
          console.error('Stats fetch error:', err);
        });
    }
  }, [activeTab]);

  // === Fetch Students ===
  useEffect(() => {
    if (activeTab === 'students') {
      setStudentsLoading(true);
      setStudentsError(null);
      adminService.getUsers('student')
        .then((response) => {
          if (response.success && response.data?.users) {
            setStudents(response.data.users || []);
          }
          setStudentsLoading(false);
        })
        .catch((err) => {
          setStudentsError('Failed to fetch students');
          setStudentsLoading(false);
          console.error('Students fetch error:', err);
        });
    }
  }, [activeTab]);

  // === Fetch Teachers ===
  useEffect(() => {
    if (activeTab === 'teachers') {
      setTeachersLoading(true);
      setTeachersError(null);
      adminService.getUsers('teacher')
        .then((response) => {
          if (response.success && response.data?.users) {
            setTeachers(response.data.users || []);
          }
          setTeachersLoading(false);
        })
        .catch((err) => {
          setTeachersError('Failed to fetch teachers');
          setTeachersLoading(false);
          console.error('Teachers fetch error:', err);
        });
    }
  }, [activeTab]);

  // === Handle OD Request Review ===
  const handleReviewODRequest = async (requestId, status, comments) => {
    try {
      await adminService.reviewODRequest(requestId, status, comments);
      // Reload OD requests after review
      const response = await adminService.getODRequests();
      if (response.success && response.data) {
        const odRequestsArray = Array.isArray(response.data) ? response.data : [];
        const transformedData = odRequestsArray.map(req => ({
          _id: req._id,
          studentName: req.student?.name || 'N/A',
          rollNo: req.student?.rollNumber || 'N/A',
          reason: req.reason || '',
          description: req.description || '',
          date: req.date ? new Date(req.date).toISOString().split('T')[0] : '',
          status: req.status || 'Pending',
          department: req.student?.department || req.department || 'N/A',
          teacherApproved: req.teacherApproved || false,
          teacherApprovedBy: req.teacherApprovedBy?.name || null,
          teacherComments: req.teacherComments || '',
          adminApproved: req.adminApproved || false,
          adminApprovedBy: req.adminApprovedBy?.name || null,
          adminComments: req.adminComments || '',
          documentUrl: req.documentUrl || null,
          createdAt: req.createdAt,
          teacherApprovedAt: req.teacherApprovedAt,
          adminApprovedAt: req.adminApprovedAt
        }));
        setOdRequests(transformedData);
      }
      alert(`OD request ${status.toLowerCase()} successfully!`);
    } catch (err) {
      console.error('Error reviewing OD request:', err);
      alert('Failed to review OD request: ' + (err.message || 'Unknown error'));
    }
  };

  // === Fetch OD Requests ===
  useEffect(() => {
    if (activeTab === 'odrequests') {
      setOdLoading(true);
      setOdError(null);
      adminService.getODRequests()
        .then((response) => {
          if (response.success && response.data) {
            // The API returns data as an array directly
            const odRequestsArray = Array.isArray(response.data) ? response.data : [];
            // Transform the data to match the expected format
            const transformedData = odRequestsArray.map(req => ({
              _id: req._id,
              studentName: req.student?.name || 'N/A',
              rollNo: req.student?.rollNumber || 'N/A',
              reason: req.reason || '',
              description: req.description || '',
              date: req.date ? new Date(req.date).toISOString().split('T')[0] : '',
              status: req.status || 'Pending',
              department: req.student?.department || req.department || 'N/A',
              teacherApproved: req.teacherApproved || false,
              teacherApprovedBy: req.teacherApprovedBy?.name || null,
              teacherComments: req.teacherComments || '',
              adminApproved: req.adminApproved || false,
              adminApprovedBy: req.adminApprovedBy?.name || null,
              adminComments: req.adminComments || '',
              documentUrl: req.documentUrl || null,
              createdAt: req.createdAt,
              teacherApprovedAt: req.teacherApprovedAt,
              adminApprovedAt: req.adminApprovedAt
            }));
            setOdRequests(transformedData);
          } else {
            setOdRequests([]);
          }
          setOdLoading(false);
        })
        .catch((err) => {
          setOdError('Failed to fetch OD requests: ' + (err.message || 'Unknown error'));
          setOdLoading(false);
          console.error('OD requests fetch error:', err);
        });
    }
  }, [activeTab]);

  // === RENDER DASHBOARD ===
  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      {statsLoading && (
        <div className="text-center py-8 text-gray-500">Loading statistics...</div>
      )}
      {statsError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-center">
          {statsError}
        </div>
      )}
      {!statsLoading && !statsError && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <GraduationCap className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Students</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalStudents}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Teachers</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalTeachers}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Subjects</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalSubjects}</p>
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
                <p className="text-2xl font-bold text-gray-900">{stats.avgAttendance || 0}%</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <Users className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Low Attendance</p>
                <p className="text-2xl font-bold text-gray-900">{stats.lowAttendanceCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Settings className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Classes</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalClasses}</p>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Quick Actions */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => {
              setNewUserType('student');
              setShowAddUserModal(true);
            }}
            className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors text-left"
          >
            <div className="p-2 bg-blue-100 rounded-lg">
              <UserPlus className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Add Student</h4>
              <p className="text-sm text-gray-600">Register new student with biometrics</p>
            </div>
          </button>
          <button
            onClick={() => {
              setNewUserType('teacher');
              setShowAddUserModal(true);
            }}
            className="flex items-center gap-3 p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors text-left"
          >
            <div className="p-2 bg-green-100 rounded-lg">
              <GraduationCap className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Add Teacher</h4>
              <p className="text-sm text-gray-600">Register new faculty member</p>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors text-left">
            <div className="p-2 bg-purple-100 rounded-lg">
              <BarChart3 className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h4 className="font-medium text-gray-900">Generate Reports</h4>
              <p className="text-sm text-gray-600">Download attendance analytics</p>
            </div>
          </button>
        </div>
      </div>
      {/* Recent Alerts */}
      {!statsLoading && !statsError && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Alerts</h3>
          <div className="space-y-3">
            {stats.lowAttendanceCount === 0 ? (
              <p className="text-center text-gray-400 py-2">No alerts</p>
            ) : (
              <div className="text-center text-gray-600 py-2">
                {stats.lowAttendanceCount} student(s) with low attendance (&lt;75%)
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderStudentManagement = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Student Management</h2>
        <button
          onClick={() => {
            setNewUserType('student');
            setShowAddUserModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Student
        </button>
      </div>
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        {studentsLoading && (
          <div className="text-center py-8 text-gray-500">Loading students...</div>
        )}
        {studentsError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-center mb-4">
            {studentsError}
          </div>
        )}
        {!studentsLoading && !studentsError && (
          <>
            <div className="flex justify-between items-center mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search students..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Student Info</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Roll Number</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Department</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Year</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-gray-400">
                        No students found
                      </td>
                    </tr>
                  ) : (
                    students.map((student) => (
                      <tr key={student._id || student.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(student.name || 'student')}`}
                              alt={student.name}
                              className="w-8 h-8 rounded-full"
                            />
                            <div>
                              <p className="font-medium text-gray-900">{student.name}</p>
                              <p className="text-sm text-gray-600">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">{student.rollNumber || 'N/A'}</td>
                        <td className="py-3 px-4">{student.department || 'N/A'}</td>
                        <td className="py-3 px-4">{student.year ? `Year ${student.year}` : 'N/A'}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            student.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {student.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-2">
                            <button className="text-blue-600 hover:text-blue-800 p-1">
                              <Edit className="w-4 h-4" />
                            </button>
                            <button className="text-red-600 hover:text-red-800 p-1">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );

  const renderTeacherManagement = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Teacher Management</h2>
        <button
          onClick={() => {
            setNewUserType('teacher');
            setShowAddUserModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Teacher
        </button>
      </div>
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        {teachersLoading && (
          <div className="text-center py-8 text-gray-500">Loading teachers...</div>
        )}
        {teachersError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-center mb-4">
            {teachersError}
          </div>
        )}
        {!teachersLoading && !teachersError && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Teacher Info</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Employee ID</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Department</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {teachers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-gray-400">
                      No teachers found
                    </td>
                  </tr>
                ) : (
                  teachers.map((teacher) => (
                    <tr key={teacher._id || teacher.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(teacher.name || 'teacher')}`}
                            alt={teacher.name}
                            className="w-8 h-8 rounded-full"
                          />
                          <div>
                            <p className="font-medium text-gray-900">{teacher.name}</p>
                            <p className="text-sm text-gray-600">{teacher.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">{teacher.employeeId || 'N/A'}</td>
                      <td className="py-3 px-4">{teacher.department || 'N/A'}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          teacher.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {teacher.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button className="text-blue-600 hover:text-blue-800 p-1">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button className="text-red-600 hover:text-red-800 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // ---- OD REQUESTS TAB (FETCHED FROM DB) ----
  const renderOdRequests = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">OD Requests</h2>
      </div>
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        {odLoading && (
          <div className="text-center py-6 text-gray-400 font-medium">Loading OD requests...</div>
        )}
        {odError && (
          <div className="text-center py-6 text-red-500 font-medium">{odError}</div>
        )}
        {!odLoading && !odError && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Student Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Roll No</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Department</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Reason</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {odRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-gray-400">
                      No OD requests found.
                    </td>
                  </tr>
                ) : (
                  odRequests.map(req => (
                    <tr key={req._id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">{req.studentName}</td>
                      <td className="py-3 px-4">{req.rollNo}</td>
                      <td className="py-3 px-4">{req.department || "—"}</td>
                      <td className="py-3 px-4">{req.reason}</td>
                      <td className="py-3 px-4">{req.date}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          req.status === "Pending" ? "bg-yellow-100 text-yellow-800" :
                            req.status === "Teacher Approved" ? "bg-blue-100 text-blue-800" :
                              req.status === "Approved" ? "bg-green-100 text-green-800" :
                                req.status === "Rejected" ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-800"
                        }`}>{req.status}</span>
                        {req.status === "Teacher Approved" && (
                          <span className="block text-xs text-blue-600 mt-1">Awaiting Admin Approval</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {(req.status === "Teacher Approved" || req.status === "Pending") && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleReviewODRequest(req._id, 'Approved', '')}
                              className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => {
                                const comments = prompt('Enter rejection reason (optional):');
                                if (comments !== null) {
                                  handleReviewODRequest(req._id, 'Rejected', comments || '');
                                }
                              }}
                              className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {(req.status === "Approved" || req.status === "Rejected") && (
                          <span className="text-xs text-gray-500">Finalized</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // Helper function to parse class (e.g., "III CSE A" -> {year: "3", department: "CSE", section: "A"})
  const parseClass = (classStr) => {
    if (!classStr || classStr === 'Select class' || classStr === '') {
      return { year: null, department: null, section: null };
    }
    const parts = classStr.trim().split(' ').filter(p => p.length > 0);
    const romanToNumber = { 'I': '1', 'II': '2', 'III': '3', 'IV': '4' };
    const year = parts[0] ? (romanToNumber[parts[0]] || parts[0]) : null;
    const department = parts[1] || null;
    const section = parts[2] || null;
    return { year, department, section };
  };

  // Handle form submission
  const handleSubmitUser = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      // Basic validation
      if (!formData.name || !formData.name.trim()) {
        setFormError('Name is required');
        setFormSubmitting(false);
        return;
      }

      if (!formData.email || !formData.email.trim()) {
        setFormError('Email is required');
        setFormSubmitting(false);
        return;
      }

      if (!formData.password || formData.password.length < 6) {
        setFormError('Password must be at least 6 characters');
        setFormSubmitting(false);
        return;
      }

      // Validate email domain
      const emailDomain = newUserType === 'student' ? 'srishakthi.ac.in' : 'siet.ac.in';
      if (!formData.email.includes(emailDomain)) {
        setFormError(`Email must contain @${emailDomain} domain`);
        setFormSubmitting(false);
        return;
      }

      let userData = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: newUserType,
      };

      // Only add phone if it's provided and not empty
      if (formData.phone && formData.phone.trim()) {
        userData.phone = formData.phone.trim();
      }

      if (newUserType === 'student') {
        const { year, department, section } = parseClass(formData.class);
        
        if (!formData.rollNumber || !formData.rollNumber.trim()) {
          setFormError('Roll number is required');
          setFormSubmitting(false);
          return;
        }
        
        if (!formData.class || formData.class === '' || formData.class === 'Select class') {
          setFormError('Please select a class');
          setFormSubmitting(false);
          return;
        }
        
        if (!department) {
          setFormError('Please select a valid class');
          setFormSubmitting(false);
          return;
        }
        
        userData.rollNumber = formData.rollNumber.trim().toUpperCase();
        userData.department = department;
        if (year) userData.year = year.toString();
        if (section) userData.section = section.toUpperCase();
      } else if (newUserType === 'teacher') {
        if (!formData.department || formData.department === '' || formData.department === 'Select department') {
          setFormError('Department is required');
          setFormSubmitting(false);
          return;
        }
        userData.department = formData.department;
        if (formData.employeeId && formData.employeeId.trim()) {
          userData.employeeId = formData.employeeId.trim().toUpperCase();
        }
      }

      console.log('Submitting user data:', userData); // Debug log
      const response = await adminService.createUser(userData);
      
      if (response.success) {
        // Reset form
        setFormData({
          name: '',
          email: '',
          password: '',
          phone: '',
          rollNumber: '',
          class: '',
          department: '',
          employeeId: '',
        });
        setShowAddUserModal(false);
        
        // Refresh the appropriate list and stats
        if (newUserType === 'student') {
          // Refetch students if on students tab
          if (activeTab === 'students') {
            setStudentsLoading(true);
            adminService.getUsers('student')
              .then((response) => {
                if (response.success && response.data?.users) {
                  setStudents(response.data.users || []);
                }
                setStudentsLoading(false);
              })
              .catch((err) => {
                setStudentsError('Failed to refresh students');
                setStudentsLoading(false);
              });
          }
          // Refresh stats if on dashboard tab
          if (activeTab === 'dashboard') {
            adminService.getStats()
              .then((response) => {
                if (response.success && response.data?.stats) {
                  setStats({
                    totalStudents: response.data.stats.totalStudents || 0,
                    totalTeachers: response.data.stats.totalTeachers || 0,
                    totalSubjects: response.data.stats.totalSubjects || 0,
                    totalClasses: response.data.stats.totalClasses || 0,
                    lowAttendanceCount: response.data.stats.lowAttendanceCount || 0,
                    avgAttendance: response.data.stats.avgAttendance || 0,
                    activeClasses: response.data.stats.activeClasses || 0,
                  });
                }
              })
              .catch((err) => {
                console.error('Stats refresh error:', err);
              });
          }
        } else if (newUserType === 'teacher') {
          // Refetch teachers if on teachers tab
          if (activeTab === 'teachers') {
            setTeachersLoading(true);
            adminService.getUsers('teacher')
              .then((response) => {
                if (response.success && response.data?.users) {
                  setTeachers(response.data.users || []);
                }
                setTeachersLoading(false);
              })
              .catch((err) => {
                setTeachersError('Failed to refresh teachers');
                setTeachersLoading(false);
              });
          }
          // Refresh stats if on dashboard tab
          if (activeTab === 'dashboard') {
            adminService.getStats()
              .then((response) => {
                if (response.success && response.data?.stats) {
                  setStats({
                    totalStudents: response.data.stats.totalStudents || 0,
                    totalTeachers: response.data.stats.totalTeachers || 0,
                    totalSubjects: response.data.stats.totalSubjects || 0,
                    totalClasses: response.data.stats.totalClasses || 0,
                    lowAttendanceCount: response.data.stats.lowAttendanceCount || 0,
                    avgAttendance: response.data.stats.avgAttendance || 0,
                    activeClasses: response.data.stats.activeClasses || 0,
                  });
                }
              })
              .catch((err) => {
                console.error('Stats refresh error:', err);
              });
          }
        }
      } else {
        setFormError(response.message || 'Failed to create user');
      }
    } catch (error) {
      // Try to extract a more detailed error message
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          error.message || 
                          'Failed to create user. Please check all fields and try again.';
      setFormError(errorMessage);
      console.error('Create user error:', error);
      if (error.response?.data) {
        console.error('Error details:', error.response.data);
      }
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCloseModal = () => {
    setShowAddUserModal(false);
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      rollNumber: '',
      class: '',
      department: '',
      employeeId: '',
    });
    setFormError(null);
  };

  const renderAddUserModal = () => {
    if (!showAddUserModal) return null;
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">
                Add New {newUserType === 'student' ? 'Student' : 'Teacher'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
          </div>
          <div className="p-6">
            {formError && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                {formError}
              </div>
            )}
            <form className="space-y-6" onSubmit={handleSubmitUser}>
              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder={`Enter ${newUserType === 'student' ? '@srishakthi.ac.in' : '@siet.ac.in'} email`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                      minLength={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter password (min 6 characters)"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter phone number"
                    />
                  </div>
                  {newUserType === 'student' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Roll Number *</label>
                        <input
                          type="text"
                          name="rollNumber"
                          value={formData.rollNumber}
                          onChange={handleInputChange}
                          required
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter roll number"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Class *</label>
                        <select 
                          name="class"
                          value={formData.class}
                          onChange={handleInputChange}
                          required
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Select class</option>
                          <option>I CSE A</option>
                          <option>I CSE B</option>
                          <option>II CSE A</option>
                          <option>II CSE B</option>
                          <option>III CSE A</option>
                          <option>III CSE B</option>
                          <option>IV CSE A</option>
                          <option>IV CSE B</option>
                        </select>
                      </div>
                    </>
                  )}
                  {newUserType === 'teacher' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Employee ID</label>
                        <input
                          type="text"
                          name="employeeId"
                          value={formData.employeeId}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter employee ID"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Department *</label>
                        <select 
                          name="department"
                          value={formData.department}
                          onChange={handleInputChange}
                          required
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Select department</option>
                          <option>Computer Science</option>
                          <option>Information Technology</option>
                          <option>Electronics and Communication</option>
                          <option>Mechanical Engineering</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>
              {/* Biometric Information */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Biometric Registration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Camera className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <h4 className="font-medium text-gray-900 mb-2">Face Registration</h4>
                    <p className="text-sm text-gray-600 mb-4">Capture face for biometric verification</p>
                    <button
                      type="button"
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Capture Face
                    </button>
                  </div>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Fingerprint className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <h4 className="font-medium text-gray-900 mb-2">Fingerprint Registration</h4>
                    <p className="text-sm text-gray-600 mb-4">Scan fingerprint for verification</p>
                    <button
                      type="button"
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Scan Fingerprint
                    </button>
                  </div>
                </div>
              </div>
              {/* Submit Button */}
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={formSubmitting}
                  className="px-6 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {formSubmitting ? 'Creating...' : `Register ${newUserType === 'student' ? 'Student' : 'Teacher'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  };

  // --- PROFILE DROPDOWN/POPOVER ---
  const userProfileImage = user && user.profileImage ? user.profileImage : `https://api.dicebear.com/7.x/avataaars/svg?seed=Admin`;
  const userName = user && user.name ? user.name : "Admin";
  const userEmail = user && user.email ? user.email : "admin@example.com";
  const userId = user && (user.id || user._id) ? (user.id || user._id) : "00000000";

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
                <img
                  src={userProfileImage}
                  alt={userName}
                  className="w-8 h-8 rounded-full"
                />
                <div className="text-left">
                  <p className="font-medium text-gray-900">{userName}</p>
                  <p className="text-sm text-gray-600">Administrator</p>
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
                  onClick={() => setActiveTab('students')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'students' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Students
                </button>
                <button
                  onClick={() => setActiveTab('teachers')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'teachers' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Teachers
                </button>
                <button
                  onClick={() => setActiveTab('odrequests')}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    activeTab === 'odrequests' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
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
        <div className="absolute top-16 left-4 bg-white rounded-lg shadow-xl border border-gray-200 p-6 z-50 min-w-80">
          <div className="flex items-center gap-4 mb-4">
            <img
              src={userProfileImage}
              alt={userName}
              className="w-16 h-16 rounded-full"
            />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{userName}</h3>
              <p className="text-sm text-gray-600">{userEmail}</p>
              <p className="text-sm text-purple-600 font-medium">System Administrator</p>
            </div>
          </div>
          <div className="border-t border-gray-200 pt-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Admin ID</p>
                <p className="font-medium">A{(userId || '').toString().toUpperCase()}</p>
              </div>
              <div>
                <p className="text-gray-600">Role</p>
                <p className="font-medium">Super Admin</p>
              </div>
              <div>
                <p className="text-gray-600">Access Level</p>
                <p className="font-medium">Full Access</p>
              </div>
              <div>
                <p className="text-gray-600">Last Login</p>
                <p className="font-medium">Just now</p>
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
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'students' && renderStudentManagement()}
        {activeTab === 'teachers' && renderTeacherManagement()}
        {activeTab === 'odrequests' && renderOdRequests()}
      </main>

      {/* Add User Modal */}
      {renderAddUserModal()}
    </div>
  );
};

export default AdminDashboard;