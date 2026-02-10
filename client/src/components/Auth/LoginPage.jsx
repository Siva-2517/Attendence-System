import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, GraduationCap, AlertCircle, Eye, EyeOff, CheckCircle, Loader } from 'lucide-react';
import { authService } from "../../services/apiService";

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Ref to avoid repeated navigation after success
  const hasRedirected = useRef(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    const savedRemember = localStorage.getItem('rememberMe') === 'true';
    if (savedEmail && savedRemember) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const determineUserRole = (email) => {
    if (typeof email !== 'string') return null;
    const lower = email.toLowerCase();
    if (lower.endsWith('@siet.ac.in')) return { role: 'teacher', domain: 'SIET' };
    if (lower.endsWith('@srishakthi.ac.in')) return { role: 'student', domain: 'Sri Shakthi' };
    if (lower.endsWith('@edu.ac.in')) return { role: 'admin', domain: 'Admin' };
    return null;
  };

  const institutionalEmailPattern = /^([a-zA-Z0-9._%+-]+)@(siet\.ac\.in|srishakthi\.ac\.in|edu\.ac\.in)$/;

  const validateEmail = (value) => {
    setEmail(value);
    setEmailError('');
    setError('');

    if (!value) {
      setEmailError('');
      return;
    }

    if (!institutionalEmailPattern.test(value.trim())) {
      setEmailError(
        value.includes('@')
          ? 'Please use institutional email (@siet.ac.in, @srishakthi.ac.in, or @edu.ac.in)'
          : 'Please enter a valid email address'
      );
    } else {
      setEmailError('');
    }
  };

  const validatePassword = (value) => {
    setPassword(value);
    setPasswordError('');
    setError('');
    if (value && value.length < 6) {
      setPasswordError('Password must be at least 6 characters');
    } else {
      setPasswordError('');
    }
  };

  const getRedirectPathByRole = (role) => {
    switch (role) {
      case 'admin':
        return '/admin';
      case 'teacher':
        return '/teacher';
      case 'student':
        return '/student';
      default:
        return '/';
    }
  };

  // Store both JWT and role in localStorage as per requirements
  const storeTokenAndRole = (token, user) => {
    if (!token || !user) return;
    // Store token in both 'token' and 'authToken' for compatibility
    localStorage.setItem('token', token);
    localStorage.setItem('authToken', token);
    // Store user object which includes role
    localStorage.setItem('user', JSON.stringify(user));
    // Also store userRole for backward compatibility
    if (user.role) {
      localStorage.setItem('userRole', user.role);
    }
  };

  const clearTokenAndRole = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    sessionStorage.removeItem('authToken');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setEmailError('');
    setPasswordError('');
    hasRedirected.current = false; // Reset on submit

    let valid = true;
    if (!email.trim()) {
      setEmailError('Email is required');
      valid = false;
    } else if (!institutionalEmailPattern.test(email.trim())) {
      setEmailError(
        email.includes('@')
          ? 'Please use institutional email (@siet.ac.in, @srishakthi.ac.in, or @edu.ac.in)'
          : 'Please enter a valid email address'
      );
      valid = false;
    }
    if (!password) {
      setPasswordError('Password is required');
      valid = false;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      valid = false;
    }
    if (!valid) return;

    const roleInfo = determineUserRole(email.trim());
    if (!roleInfo) {
      setEmailError('Please use institutional email (@siet.ac.in, @srishakthi.ac.in, or @edu.ac.in)');
      return;
    }

    setIsLoading(true);

    try {
      // Integration with backend using authService.login (axios in apiService.js)
      const response = await authService.login(email.trim(), password); // Expect { token, user }
      
      if (!response || !response.token || !response.user) {
        throw new Error("Invalid response from server.");
      }

      // authService.login already stores token and user, but we also store userRole for compatibility
      if (response.user && response.user.role) {
        localStorage.setItem('userRole', response.user.role);
      }

      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email.trim());
        localStorage.setItem('rememberMe', 'true');
      } else {
        localStorage.removeItem('rememberedEmail');
        localStorage.removeItem('rememberMe');
      }

      setSuccessMessage(`Welcome back, ${response.user?.name || response.user?.email || 'User'}!`);

      const redirectPath = getRedirectPathByRole(response.user.role);

      if (!hasRedirected.current) {
        hasRedirected.current = true;
        setTimeout(() => {
          // Check again to ensure not re-navigating
          if (hasRedirected.current) {
            navigate(redirectPath, { replace: true });
          }
        }, 800);
      }
    } catch (err) {
      clearTokenAndRole();

      if (
        err &&
        (err.message === "Network Error" ||
          err.code === "ECONNABORTED" ||
          (err.response && err.response.status === 0) ||
          (!err.response && !err.status))
      ) {
        setError(
          "Network error: Unable to connect to the authentication server. Please check your connection or try again later."
        );
      } else {
        setError(
          err?.response?.data?.message ||
          err?.message ||
          'Invalid email or password. Please try again.'
        );
      }
      setPassword('');
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setEmailError('');
    setPasswordError('');
    setIsLoading(true);
    hasRedirected.current = false; // Reset on quick login

    try {
      const response = await authService.login(demoEmail, demoPassword);

      if (!response || !response.token || !response.user) {
        throw new Error("Invalid response from server.");
      }

      // authService.login already stores token and user, but we also store userRole for compatibility
      if (response.user && response.user.role) {
        localStorage.setItem('userRole', response.user.role);
      }

      setSuccessMessage(`Welcome, ${response.user?.name || response.user?.email || 'User'}!`);

      const redirectPath = getRedirectPathByRole(response.user.role);

      if (!hasRedirected.current) {
        hasRedirected.current = true;
        setTimeout(() => {
          if (hasRedirected.current) {
            navigate(redirectPath, { replace: true });
          }
        }, 800);
      }
    } catch (err) {
      clearTokenAndRole();

      if (
        err &&
        (err.message === "Network Error" ||
          err.code === "ECONNABORTED" ||
          (err.response && err.response.status === 0) ||
          (!err.response && !err.status))
      ) {
        setError(
          "Network error: Unable to connect to the authentication server. Please check your connection or try again later."
        );
      } else {
        setError(
          err?.response?.data?.message ||
          err?.message ||
          'Login failed. Please try again.'
        );
      }
      setPassword('');
    } finally {
      setIsLoading(false);
    }
  };

  const roleInfo = email ? determineUserRole(email) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full mb-4 shadow-lg transform hover:scale-110 transition-transform duration-300">
            <GraduationCap className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Attendance Management System
          </h1>
          <p className="text-gray-600">Sign in to your account</p>
          
          {roleInfo && (
            <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-gray-200">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700">
                Signing in as {roleInfo.role === 'teacher' ? 'Teacher' : roleInfo.role === 'student' ? 'Student' : 'Admin'}
              </span>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <form onSubmit={handleLogin} className="space-y-6">
            
            {successMessage && (
              <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm animate-slide-down">
                <CheckCircle className="w-5 h-5" />
                <span>{successMessage}</span>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm animate-shake">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => validateEmail(e.target.value)}
                  className={`w-full pl-11 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                    emailError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                  placeholder="Enter your institutional email"
                  disabled={isLoading}
                  autoComplete="email"
                />
              </div>
              {emailError && (
                <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {emailError}
                </p>
              )}
              
              {!emailError && !email && (
                <div className="mt-2 text-xs text-gray-500 space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                    <span>Teachers: @siet.ac.in</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                    <span>Students: @srishakthi.ac.in</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-purple-500 rounded-full"></div>
                    <span>Admin: @edu.ac.in</span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => validatePassword(e.target.value)}
                  className={`w-full pl-11 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                    passwordError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                  placeholder="Enter your password"
                  disabled={isLoading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {passwordError && (
                <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {passwordError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  disabled={isLoading}
                />
                <span className="ml-2 text-sm text-gray-600">Remember me</span>
              </label>
              <button
                type="button"
                className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
                disabled={isLoading}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={
                isLoading ||
                !!emailError ||
                !!passwordError
              }
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader className="w-5 h-5 animate-spin" />
                  Signing In...
                </div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
          </div>
          <br />

          <p className="mt-6 text-center text-xs text-gray-500">
            Protected by institutional authentication • {new Date().getFullYear()}
          </p>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Need help? Contact{' '}
            <a href="mailto:support@institution.edu" className="text-blue-600 hover:text-blue-800 font-medium">
              IT Support
            </a>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slide-down {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
        
        .animate-slide-down {
          animation: slide-down 0.3s ease-out;
        }
        
        .animate-shake {
          animation: shake 0.5s ease-out;
        }
      `}</style>
    </div>
  );
};

export default LoginPage;