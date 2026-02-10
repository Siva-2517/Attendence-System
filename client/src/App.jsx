// src/App.jsx

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation
} from "react-router-dom";

import LoginPage from "./components/Auth/LoginPage";
import AdminDashboard from "./components/Admin/AdminDashboard";
import TeacherDashboard from "./components/Teacher/TeacherDashboard";
import StudentDashboard from "./components/Student/StudentDashboard";

/* ---------------- Protected Route ---------------- */

function ProtectedRoute({ allowedRoles }) {
  const token = localStorage.getItem("token") || localStorage.getItem("authToken");
  const userStr = localStorage.getItem("user");
  let user = null;
  try {
    user = userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    console.error('Error parsing user from localStorage:', e);
    user = null;
  }
  const location = useLocation();

  // Not logged in
  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Role not allowed
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // If authorized, render nested route
  return <Outlet />;
}

/* ---------------- Unauthorized Page ---------------- */

function Unauthorized() {
  return (
    <div style={{ padding: "40px", textAlign: "center" }}>
      <h2>🚫 Unauthorized Access</h2>
      <p>You do not have permission to view this page.</p>
    </div>
  );
}

/* ---------------- App ---------------- */

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login */}
        <Route
          path="/login"
          element={
            <AuthRedirect>
              <LoginPage />
            </AuthRedirect>
          }
        />

        {/* Admin Dashboard */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        {/* Teacher Dashboard */}
        <Route element={<ProtectedRoute allowedRoles={["teacher"]} />}>
          <Route path="/teacher" element={<TeacherDashboard />} />
        </Route>

        {/* Student Dashboard */}
        <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
          <Route path="/student" element={<StudentDashboard />} />
        </Route>

        {/* Unauthorized */}
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Default - if user is authenticated, redirect to dashboard based on role */}
        <Route
          path="*"
          element={<DefaultRedirect />}
        />

      </Routes>
    </BrowserRouter>
  );
}

/* ------------- Helpers for Auth Redirect and Default Redirect ------------- */

// Redirects authenticated users away from /login
function AuthRedirect({ children }) {
  const token = localStorage.getItem("token") || localStorage.getItem("authToken");
  const userStr = localStorage.getItem("user");
  let user = null;
  try {
    user = userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    console.error('Error parsing user from localStorage:', e);
    user = null;
  }
  if (token && user) {
    // Redirect to their dashboard
    switch (user.role) {
      case "admin":
        return <Navigate to="/admin" replace />;
      case "teacher":
        return <Navigate to="/teacher" replace />;
      case "student":
        return <Navigate to="/student" replace />;
      default:
        return <Navigate to="/unauthorized" replace />;
    }
  }
  return children;
}

// Handles catch-all/default route for authenticated users
function DefaultRedirect() {
  const token = localStorage.getItem("token") || localStorage.getItem("authToken");
  const userStr = localStorage.getItem("user");
  let user = null;
  try {
    user = userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    console.error('Error parsing user from localStorage:', e);
    user = null;
  }
  if (token && user) {
    // Redirect to their dashboard
    switch (user.role) {
      case "admin":
        return <Navigate to="/admin" replace />;
      case "teacher":
        return <Navigate to="/teacher" replace />;
      case "student":
        return <Navigate to="/student" replace />;
      default:
        return <Navigate to="/unauthorized" replace />;
    }
  }
  // Not logged in, go to login page
  return <Navigate to="/login" replace />;
}

export default App;
