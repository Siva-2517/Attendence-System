import { useState, useEffect, useCallback } from 'react';
import { QrCode, Clock, RefreshCw, CheckCircle, Users, AlertCircle } from 'lucide-react';
import { BarChart3 } from 'lucide-react';

const API_ENDPOINT = '/api/teacher/generate-qr';

const QRCodeGenerator = ({ session }) => {
  const [qrCodes, setQRCodes] = useState([]);
  const [currentQRIndex, setCurrentQRIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(3);
  const [cycleCount, setCycleCount] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [scannedCount, setScannedCount] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [showContinuePrompt, setShowContinuePrompt] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    totalStudents: 0,
    presentStudents: 0,
    attendancePercentage: 0,
  });

  // Generate 3 unique QR code images from /api/teacher/generate-qr
  const generateQRCodes = useCallback(async () => {
    try {
      setGenerating(true);
      setError(null);

      // Send subjectId and classId in the POST body
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: session.subjectId || session.subject_id || session.subject?.id || session.subject?._id,
          classId: session.classId || session.class_id || session.class?.id || session.class?._id,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to generate QR codes');
      }

      const response = await res.json();

      // API could return a single image or an array (token or image)
      // We'll expect: { qrCodes: [ { image: "...base64...", token: "string" }, ... ] }
      // Or fallback to: { qrCodes: [ "base64...", ... ] }
      let receivedQRCodes = [];
      if (Array.isArray(response.qrCodes) && response.qrCodes.length > 0) {
        receivedQRCodes = response.qrCodes;
      } else if (response.qrCode) {
        receivedQRCodes = [response.qrCode];
      } else {
        throw new Error('No QR codes received from server');
      }

      // Normalize output: use .image property, else treat as string (token or base64 image)
      const qrImages = [];
      for (let i = 0; i < receivedQRCodes.length; ++i) {
        let entry = receivedQRCodes[i];
        let imageSrc = '';
        let token = '';

        if (typeof entry === 'object' && entry !== null) {
          // Prefer .image and .token if present
          imageSrc = entry.image
            ? entry.image.startsWith('data:image') ? entry.image : `data:image/png;base64,${entry.image}`
            : '';
          token = entry.token || '';
        } else if (typeof entry === 'string') {
          // Try to detect if string is already a data URL or it's base64
          imageSrc = entry.startsWith('data:image')
            ? entry
            : `data:image/png;base64,${entry}`;
          token = '';
        }

        if (!imageSrc) continue; // skip empty

        qrImages.push({
          code: token,
          image: imageSrc,
          validUntil: new Date(Date.now() + 3000), // Valid for 3 seconds
          scannedBy: [],
        });
      }

      if (qrImages.length === 0) {
        throw new Error('Failed to generate QR code images');
      }

      setQRCodes(qrImages);
      setScannedCount(0);
      updateSessionStats(0); // Scan resets after new QR batch

    } catch (err) {
      console.error('QR Generation Error:', err);
      setError(err.message || 'Failed to generate QR codes');
      setQRCodes([]);
    } finally {
      setGenerating(false);
    }
  }, [session]);

  // Update session statistics (fake/mock for now)
  const updateSessionStats = (presentOverride) => {
    // Replace with API call if needed for live stats
    const present = typeof presentOverride === 'number' ? presentOverride : scannedCount;
    const total = 45;
    setSessionStats({
      totalStudents: total,
      presentStudents: present,
      attendancePercentage: ((present / total) * 100).toFixed(1),
    });
  };

  // Start QR code cycle
  const startQRCycle = async () => {
    if (qrCodes.length === 0) {
      await generateQRCodes();
    }
    setCurrentQRIndex(0);
    setTimeLeft(3);
    setCycleCount(0);
    setIsActive(true);
    setShowContinuePrompt(false);
  };

  // Continue with another cycle
  const continueAnotherCycle = () => {
    setCurrentQRIndex(0);
    setTimeLeft(3);
    setCycleCount(0);
    setIsActive(true);
    setShowContinuePrompt(false);
  };

  // Stop QR code cycle
  const stopQRCycle = () => {
    setIsActive(false);
    setCurrentQRIndex(0);
    setTimeLeft(3);
    setShowContinuePrompt(false);
  };

  // Main QR cycling logic
  useEffect(() => {
    if (!isActive || qrCodes.length === 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setCurrentQRIndex((prevIndex) => {
            const nextIndex = prevIndex + 1;

            if (nextIndex >= qrCodes.length) {
              setCycleCount((prevCycle) => {
                const newCycle = prevCycle + 1;
                setIsActive(false);
                setShowContinuePrompt(true);
                return newCycle;
              });
              return 0; // Reset to first QR
            }
            return nextIndex;
          });
          return 3;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, qrCodes.length]);

  // Update scanned count effect (replace with real attendance fetch if needed)
  useEffect(() => {
    updateSessionStats();
    // eslint-disable-next-line
  }, [scannedCount]);

  const currentQR = qrCodes[currentQRIndex];
  const progress =
    qrCodes.length > 0 ? ((currentQRIndex + 1) / qrCodes.length) * 100 : 0;

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-blue-600" />
            QR Code Attendance System
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            {session.subjectName} • {session.type === 'offline' ? 'Offline Mode' : 'Online Mode'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isActive ? (
            <button
              onClick={startQRCycle}
              disabled={generating}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {generating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Start QR Cycle
                </>
              )}
            </button>
          ) : (
            <button
              onClick={stopQRCycle}
              className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Stop Cycle
            </button>
          )}
        </div>
      </div>
      {/* Error Message */}
      {error && (
        <div className="mb-6 flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle className="w-5 h-5" />
          <p className="text-sm">{error}</p>
        </div>
      )}
      {/* Session Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm text-blue-600">Total Students</p>
              <p className="text-2xl font-bold text-blue-900">{sessionStats.totalStudents}</p>
            </div>
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm text-green-600">Present</p>
              <p className="text-2xl font-bold text-green-900">{sessionStats.presentStudents}</p>
            </div>
          </div>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-purple-600" />
            <div>
              <p className="text-sm text-purple-600">Attendance %</p>
              <p className="text-2xl font-bold text-purple-900">{sessionStats.attendancePercentage}%</p>
            </div>
          </div>
        </div>
      </div>
      {/* QR Code Display */}
      {qrCodes.length > 0 && (
        <div className="flex justify-center mb-6">
          <div className={`relative border-4 rounded-xl p-6 transition-all duration-300 ${
            isActive
              ? 'border-green-500 bg-green-50 shadow-xl scale-105'
              : cycleCount > 0
              ? 'border-gray-200 bg-gray-50 opacity-60'
              : 'border-blue-300 bg-blue-50'
          }`}>
            <div className="text-center">
              {/* QR Code Header */}
              <div className="flex items-center justify-center gap-2 mb-4">
                <QrCode className={`w-6 h-6 ${isActive ? 'text-green-600' : 'text-blue-600'}`} />
                <h4 className={`font-semibold text-lg ${isActive ? 'text-green-900' : 'text-gray-900'}`}>
                  QR Code {currentQRIndex + 1} of {qrCodes.length}
                </h4>
              </div>
              {/* QR Code Image */}
              {currentQR && (
                <div className="bg-white rounded-xl p-6 mb-4 shadow-inner border-2 border-gray-200">
                  <img
                    src={currentQR.image}
                    alt={`QR Code ${currentQRIndex + 1}`}
                    className="w-64 h-64 mx-auto"
                  />
                </div>
              )}
              {/* Status and Timer */}
              {isActive ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-green-600 font-semibold">Active - Scan Now!</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                    <Clock className="w-4 h-4" />
                    <span className="font-mono text-lg font-bold text-gray-900">{timeLeft}s</span>
                    <span>remaining</span>
                  </div>
                  {/* Progress Bar */}
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-1000"
                      style={{ width: `${((3 - timeLeft) / 3) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500">
                    QR {currentQRIndex + 1} of {qrCodes.length}
                  </p>
                </div>
              ) : showContinuePrompt ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                    <span className="text-blue-600 font-medium">One Cycle Completed</span>
                  </div>
                  <p className="text-sm text-gray-600">All {qrCodes.length} QR codes have been displayed</p>
                  <p className="text-xs text-gray-500">Total scans: {scannedCount}</p>
                </div>
              ) : cycleCount > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle className="w-5 h-5 text-gray-500" />
                    <span className="text-gray-600 font-medium">Session Ended</span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {cycleCount} cycle{cycleCount > 1 ? 's' : ''} completed • {scannedCount} scans
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <QrCode className="w-5 h-5 text-blue-600" />
                    <span className="text-blue-600 font-medium">Ready to Start</span>
                  </div>
                  <p className="text-sm text-gray-600">Click "Start QR Cycle" to begin</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Cycle Progress */}
      {qrCodes.length > 0 && isActive && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-900">Cycle Progress</span>
            <span className="text-sm font-bold text-blue-900">{progress.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-3">
            <div 
              className="bg-blue-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between items-center mt-3 text-xs text-blue-700">
            <span>QR {currentQRIndex + 1} of {qrCodes.length}</span>
            <span>Each QR changes every 3 seconds</span>
          </div>
        </div>
      )}
      {/* Continue Cycle Prompt */}
      {showContinuePrompt && !isActive && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-xl p-6 shadow-lg">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-blue-600" />
            </div>
            <h4 className="text-xl font-bold text-gray-900 mb-2">One Cycle Completed!</h4>
            <p className="text-gray-600 mb-2">All {qrCodes.length} QR codes have been displayed once.</p>
            <p className="text-sm text-gray-500 mb-6">
              {scannedCount > 0 
                ? `${scannedCount} student${scannedCount > 1 ? 's have' : ' has'} scanned so far`
                : 'No scans recorded yet'
              }
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={continueAnotherCycle}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all transform hover:scale-105 shadow-lg"
              >
                <RefreshCw className="w-5 h-5" />
                Start Another Cycle
              </button>
              <button
                onClick={() => {
                  setShowContinuePrompt(false);
                  stopQRCycle();
                }}
                className="flex items-center gap-2 bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
              >
                <CheckCircle className="w-5 h-5" />
                End Session
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-4">
              Click "Start Another Cycle" if more students need to scan
            </p>
          </div>
        </div>
      )}
      {/* Instructions */}
      {!isActive && qrCodes.length === 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
          <QrCode className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h4 className="font-semibold text-gray-900 mb-2">QR Code Attendance System</h4>
          <p className="text-sm text-gray-600 mb-4">
            Generate rotating QR codes for students to scan and mark attendance
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-left text-sm text-gray-600">
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-blue-600">1</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Generate QR</p>
                <p className="text-xs">Click start to generate 3 unique QR codes</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-green-600">2</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Students Scan</p>
                <p className="text-xs">Each QR valid for 3 seconds only</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-purple-600">3</span>
              </div>
              <div>
                <p className="font-medium text-gray-900">Auto Mark</p>
                <p className="text-xs">Attendance recorded automatically</p>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Important Notes */}
      {isActive && (
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-900 mb-1">Important Notes</p>
              <ul className="text-xs text-yellow-800 space-y-1">
                <li>• Students must complete biometric verification before scanning</li>
                <li>• Each QR code is valid for only 3 seconds</li>
                <li>• After 3 QR codes, you can start another cycle if needed</li>
                <li>• One complete cycle takes approximately 9 seconds</li>
                <li>• Attendance is marked instantly upon successful scan</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QRCodeGenerator;