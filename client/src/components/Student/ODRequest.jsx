import { useState, useRef } from 'react';
import { 
  FileText, 
  Upload, 
  Calendar, 
  AlertCircle, 
  CheckCircle, 
  X, 
  Loader,
  Eye,
  Clock,
  User
} from 'lucide-react';
import { studentService } from '../services/apiService';

const ODRequest = ({ studentId, darkMode, onRequestSubmitted }) => {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  // Improved Date Validation: date must be today or future AND at least 1 day in advance
  const validateDate = (selectedDate) => {
    // selectedDate: YYYY-MM-DD string
    const today = new Date();
    const selDate = new Date(selectedDate);
    // Zero out time (timezone-safe)
    selDate.setHours(0,0,0,0);

    // At least 1 day in advance (strict: selectedDate > today)
    today.setHours(0,0,0,0);
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    tomorrow.setHours(0,0,0,0);

    if (selectedDate < today.toISOString().split('T')[0]) {
      setError('OD date cannot be in the past');
      return false;
    }
    if (selDate < tomorrow) {
      setError('OD requests must be submitted at least 1 day in advance');
      return false;
    }
    setError('');
    return true;
  };

  // Handle file selection
  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type by extension and mimetype
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png'
    ];
    const allowedExtensions = /\.(pdf|jpg|jpeg|png)$/i;
    if (
      !allowedTypes.includes(selectedFile.type) ||
      !allowedExtensions.test(selectedFile.name)
    ) {
      setError('Only PDF, JPG, JPEG, and PNG files are allowed');
      setFile(null);
      setFileName('');
      setPreview(null);
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (selectedFile.size > maxSize) {
      setError('File size must be less than 5MB');
      setFile(null);
      setFileName('');
      setPreview(null);
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setError('');

    // Create preview for images
    if (selectedFile.type.startsWith('image/')) {
      const reader = new window.FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null);
    }
  };

  // Remove selected file
  const handleRemoveFile = () => {
    setFile(null);
    setFileName('');
    setPreview(null);
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Main form validation (returns error string or null)
  const validateForm = () => {
    if (!date) return 'Please select OD date';
    if (!validateDate(date)) return error || 'Invalid OD date';
    if (!reason.trim()) return 'Please provide a reason for OD';
    if (reason.trim().length < 10) return 'Reason must be at least 10 characters long';
    return null;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const errorMsg = validateForm();
    if (errorMsg) {
      setError(errorMsg);
      return;
    }

    setSubmitting(true);

    try {
      // Prepare data to send to backend
      let documentUrl = '';
      if (file) {
        documentUrl = await new Promise((resolve, reject) => {
          const reader = new window.FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
      }

      // Send to backend: API expects ({ studentId, date, reason, documentUrl })
      // Adjust as per correct API signature:
      await studentService.submitODRequest({
        studentId,
        date,
        reason: reason.trim(),
        documentUrl
      });

      setSuccess('OD request submitted successfully! You will be notified once it is reviewed.');

      setTimeout(() => {
        setReason('');
        setDate('');
        setFile(null);
        setFileName('');
        setPreview(null);
        setSuccess('');

        if (fileInputRef.current) fileInputRef.current.value = '';

        if (onRequestSubmitted) {
          onRequestSubmitted();
        }
      }, 3000);

    } catch (err) {
      console.error('OD submission error:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to submit OD request. Please try again.';
      setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // Theme classes
  const bgClass = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const textClass = darkMode ? 'text-gray-100' : 'text-gray-900';
  const textSecondaryClass = darkMode ? 'text-gray-300' : 'text-gray-600';
  const inputClass = darkMode 
    ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400' 
    : 'bg-white border-gray-300 text-gray-900';

  return (
    <div className={`${bgClass} rounded-xl p-6 shadow-sm border`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className={`p-2 ${darkMode ? 'bg-blue-900' : 'bg-blue-100'} rounded-lg`}>
          <FileText className={`w-6 h-6 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
        </div>
        <div>
          <h3 className={`text-lg font-semibold ${textClass}`}>
            Submit On-Duty Request
          </h3>
          <p className={`text-sm ${textSecondaryClass}`}>
            Request OD for official activities or events
          </p>
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-4 flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 animate-slide-down">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{success}</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 animate-shake">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Date Field */}
        <div>
          <label className={`block text-sm font-medium ${textClass} mb-2`}>
            OD Date *
          </label>
          <div className="relative">
            <Calendar className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} />
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                // No inline validation error display here, handled on submit
              }}
              min={new Date(Date.now() + 24*60*60*1000).toISOString().split('T')[0]}
              className={`w-full pl-11 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${inputClass}`}
              required
              disabled={submitting}
            />
          </div>
          <p className={`text-xs ${textSecondaryClass} mt-1`}>
            OD requests must be for at least 1 day in advance
          </p>
        </div>

        {/* Reason Field */}
        <div>
          <label className={`block text-sm font-medium ${textClass} mb-2`}>
            Reason for OD *
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Provide a detailed reason for your on-duty request (minimum 10 characters)"
            rows="4"
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none ${inputClass}`}
            required
            disabled={submitting}
            minLength={10}
            maxLength={350}
          />
          <div className="flex justify-between items-center mt-1">
            <p className={`text-xs ${textSecondaryClass}`}>
              Be specific about the activity or event
            </p>
            <p className={`text-xs ${reason.length < 10 ? 'text-red-500' : textSecondaryClass}`}>
              {reason.length}/10 characters
            </p>
          </div>
        </div>

        {/* File Upload Field */}
        <div>
          <label className={`block text-sm font-medium ${textClass} mb-2`}>
            Supporting Document (Optional)
          </label>
          
          {!file ? (
            <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              darkMode 
                ? 'border-gray-600 hover:border-gray-500 bg-gray-700/50' 
                : 'border-gray-300 hover:border-gray-400 bg-gray-50'
            }`}>
              <input
                id="od-file-input"
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                disabled={submitting}
              />
              <label htmlFor="od-file-input" className="cursor-pointer">
                <Upload className={`w-12 h-12 mx-auto mb-3 ${darkMode ? 'text-gray-400' : 'text-gray-400'}`} />
                <p className={`text-sm font-medium ${textClass} mb-1`}>
                  Click to upload document
                </p>
                <p className={`text-xs ${textSecondaryClass}`}>
                  PDF, JPG, JPEG, PNG (Max 5MB)
                </p>
              </label>
            </div>
          ) : (
            <div className={`border rounded-lg p-4 ${darkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-gray-50'}`}>
              <div className="flex items-start gap-3">
                {preview ? (
                  <img 
                    src={preview} 
                    alt="Preview" 
                    className="w-16 h-16 object-cover rounded border border-gray-300"
                  />
                ) : (
                  <div className={`w-16 h-16 flex items-center justify-center rounded ${darkMode ? 'bg-gray-600' : 'bg-gray-200'}`}>
                    <FileText className="w-8 h-8 text-gray-500" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${textClass} truncate`}>
                    {fileName}
                  </p>
                  <p className={`text-xs ${textSecondaryClass} mt-1`}>
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                  {preview && (
                    <button
                      type="button"
                      onClick={() => window.open(preview, '_blank')}
                      className="text-xs text-blue-600 hover:text-blue-800 mt-1 flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      Preview
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className={`p-1 rounded hover:bg-gray-200 ${darkMode ? 'hover:bg-gray-600' : ''} transition-colors`}
                  disabled={submitting}
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
            </div>
          )}
          <p className={`text-xs ${textSecondaryClass} mt-2`}>
            Upload invitation letter, event notification, or any supporting document
          </p>
        </div>

        {/* Important Note */}
        <div className={`p-4 rounded-lg ${darkMode ? 'bg-yellow-900/20 border-yellow-800' : 'bg-yellow-50 border-yellow-200'} border`}>
          <div className="flex gap-3">
            <AlertCircle className={`w-5 h-5 flex-shrink-0 ${darkMode ? 'text-yellow-400' : 'text-yellow-600'}`} />
            <div>
              <p className={`text-sm font-medium ${darkMode ? 'text-yellow-400' : 'text-yellow-800'} mb-1`}>
                Important Information
              </p>
              <ul className={`text-xs ${darkMode ? 'text-yellow-300' : 'text-yellow-700'} space-y-1`}>
                <li>• OD requests must be submitted at least 1 day in advance</li>
                <li>• Approval is subject to verification by faculty/admin</li>
                <li>• Keep supporting documents ready for verification</li>
                <li>• You will be notified once your request is reviewed</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting || !date || !reason.trim() || reason.length < 10}
            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader className="w-5 h-5 animate-spin" />
                Submitting Request...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Submit OD Request
              </span>
            )}
          </button>
        </div>
      </form>

      {/* Custom Animations */}
      <style>{`
        @keyframes slide-down {
          from { transform: translateY(-10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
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

export default ODRequest;