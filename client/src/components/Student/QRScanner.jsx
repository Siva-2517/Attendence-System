import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Camera, 
  X, 
  CheckCircle, 
  AlertTriangle, 
  Loader, 
  RefreshCw,
  Scan,
  Zap,
  Shield,
  Clock
} from 'lucide-react';
// import jsQR from "jsqr";

const QRScanner = ({ onClose, onScan, darkMode = false }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [cameraPermission, setCameraPermission] = useState('prompt'); // 'granted', 'denied', 'prompt'

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line
  }, []);

  // Start camera
  const startCamera = useCallback(async () => {
    setError(null);
    setScanSuccess(false);
    setIsScanning(false);
    setCameraPermission('prompt');

    try {
      if (navigator.permissions && navigator.permissions.query) {
        try {
          const status = await navigator.permissions.query({ name: 'camera' });
          setCameraPermission(status.state);
          status.onchange = () => setCameraPermission(status.state);
          if (status.state === 'denied') {
            setError('Camera access denied. Please enable camera permissions in your browser settings.');
            setIsScanning(false);
            return;
          }
        } catch (e) {
          // If permissions.query fails, fallback to getUserMedia
        }
      }

      setIsScanning(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      streamRef.current = stream;
      setCameraPermission('granted');

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (err) {
          setError('Unable to start video stream. Please check your device and browser.');
          setIsScanning(false);
          setCameraPermission('denied');
          return;
        }
      }

      startQRDetection();
    } catch (err) {
      setIsScanning(false);

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraPermission('denied');
        setError('Camera access denied. Please enable camera permissions in your browser settings.');
      } else if (err.name === 'NotFoundError' || (err.message && err.message.includes('not found'))) {
        setCameraPermission('denied');
        setError('No camera found. Please ensure your device has a camera.');
      } else {
        setCameraPermission('denied');
        setError('Unable to access camera. Please check your device settings.');
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
    setScanning(false);
  }, []);

  // QR Code detection using canvas (stub - replace with real lib in prod)
  const startQRDetection = () => {
    setScanning(true);

    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

    scanIntervalRef.current = setInterval(() => {
      attemptQRScan();
    }, 500);
  };

  // Try to detect QR and send to backend
  const attemptQRScan = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    if (video.readyState !== 4) return;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      if (canvas.width === 0 || canvas.height === 0) return;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      // In real prod, use jsQR:
      // const code = jsQR(imageData.data, canvas.width, canvas.height);
      // if (code && code.data) {
      //   handleQRDetected(code.data);
      // }

      // Simulate detection for this stub (random)
      simulateQRDetection();
    } catch (err) {
      setError('Error reading from camera. Please try restarting.');
      stopCamera();
    }
  };

  // Simulate for demo/testing purpose
  const simulateQRDetection = useCallback(() => {
    if (Math.random() > 0.96 && !scanSuccess) {
      const mockQRCode = `mock-token-${Date.now()}`;
      handleQRDetected(mockQRCode);
    }
  }, [scanSuccess]);

  // This is the new API integration.
  const handleQRDetected = useCallback(
    async (token) => {
      if (scanSuccess) return;

      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
      setScanning(false);

      setScanResult(token);

      try {
        // POST /api/student/mark-attendance with scanned QR token.
        const resp = await fetch('/api/student/mark-attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        // handle response: expect JSON
        const result = await resp.json();

        if (resp.ok) {
          setScanSuccess(true);
          setScanResult(token);

          setTimeout(() => {
            stopCamera();
            if (onScan) onScan(token);
          }, 2000);
        } else {
          let msg = result && result.message
            ? result.message
            : 'Failed to mark attendance. Please try again.';
          setError(msg);

          // Restart after short delay
          setTimeout(() => {
            setError(null);
            if (!scanSuccess && isScanning) startQRDetection();
          }, 2000);
        }
      } catch (err) {
        setError('Network error. Please try again.');
        setTimeout(() => {
          setError(null);
          if (!scanSuccess && isScanning) startQRDetection();
        }, 2000);
      }
    },
    [scanSuccess, isScanning, onScan, stopCamera]
  );

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  // Theme classes
  const bgClass = darkMode ? 'bg-gray-800' : 'bg-white';
  const textClass = darkMode ? 'text-white' : 'text-gray-900';
  const textSecondaryClass = darkMode ? 'text-gray-300' : 'text-gray-600';
  const borderClass = darkMode ? 'border-gray-700' : 'border-gray-200';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className={`w-full max-w-2xl mx-auto ${bgClass} rounded-2xl shadow-2xl overflow-hidden`}>
        
        {/* Header */}
        <div className={`p-6 border-b ${borderClass} flex justify-between items-center`}>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Scan className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className={`text-xl font-bold ${textClass}`}>QR Code Scanner</h2>
              <p className={`text-sm ${textSecondaryClass}`}>
                {scanSuccess ? 'Attendance Marked!' : 'Position QR code in the frame'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className={`p-2 rounded-full hover:bg-gray-100 ${darkMode ? 'hover:bg-gray-700 text-gray-300' : 'text-gray-600'} transition-colors`}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scanner Area */}
        <div className="relative bg-black" style={{ aspectRatio: '4/3' }}>
          
          {/* Camera not started yet */}
          {!isScanning && !scanSuccess && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6">
              <Camera className="w-20 h-20 mb-6 text-gray-400" />
              <h3 className="text-xl font-semibold mb-3">Ready to Scan</h3>
              <p className="text-sm text-gray-300 text-center mb-6">
                Position the QR code within the frame to mark attendance
              </p>
              <button
                onClick={startCamera}
                className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg"
                disabled={cameraPermission === 'denied'}
              >
                <Camera className="w-5 h-5" />
                Start Camera
              </button>
            </div>
          )}

          {/* Camera active - show video feed */}
          {isScanning && !scanSuccess && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              
              {/* Scanning overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative w-72 h-72">
                  <div className="absolute inset-0 border-4 border-transparent">
                    <div className="absolute top-0 left-0 w-16 h-16 border-l-4 border-t-4 border-blue-500"></div>
                    <div className="absolute top-0 right-0 w-16 h-16 border-r-4 border-t-4 border-blue-500"></div>
                    <div className="absolute bottom-0 left-0 w-16 h-16 border-l-4 border-b-4 border-blue-500"></div>
                    <div className="absolute bottom-0 right-0 w-16 h-16 border-r-4 border-b-4 border-blue-500"></div>
                  </div>
                  {scanning && (
                    <div className="absolute inset-0 overflow-hidden">
                      <div className="absolute w-full h-1 bg-blue-500 animate-scan-line shadow-lg shadow-blue-500/50"></div>
                    </div>
                  )}
                </div>
              </div>
              <div className="absolute bottom-6 left-0 right-0 text-center">
                <div className="bg-black/70 backdrop-blur-sm text-white px-6 py-3 rounded-full inline-flex items-center gap-3 border border-white/20">
                  {scanning ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      <span className="font-medium">Scanning for QR code...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5" />
                      <span className="font-medium">Position QR code in frame</span>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Success state */}
          {scanSuccess && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-green-600/90 backdrop-blur-sm">
              <div className="text-center animate-scale-in">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl">
                  <CheckCircle className="w-16 h-16 text-green-600 animate-check" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Success!</h3>
                <p className="text-green-100 mb-4">Attendance has been marked</p>
                <div className="flex items-center justify-center gap-2 text-sm">
                  <Zap className="w-4 h-4" />
                  <span>Verified & Recorded</span>
                </div>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 bg-red-600/90 backdrop-blur-sm">
              <AlertTriangle className="w-20 h-20 mb-6 text-white" />
              <h3 className="text-xl font-semibold mb-3">Camera Error</h3>
              <p className="text-sm text-red-100 text-center mb-6 max-w-md">{error}</p>
              
              {cameraPermission === 'denied' ? (
                <div className="text-center">
                  <p className="text-sm text-red-100 mb-4">
                    Please enable camera access in your browser settings and refresh the page.
                  </p>
                  <button
                    onClick={handleClose}
                    className="bg-white text-red-600 px-6 py-2 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setError(null);
                    startCamera();
                  }}
                  className="bg-white text-red-600 px-6 py-2 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>
              )}
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className={`p-6 ${bgClass} border-t ${borderClass}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                <Shield className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h4 className={`font-medium ${textClass} mb-1`}>Secure</h4>
                <p className={`text-xs ${textSecondaryClass}`}>
                  Biometric verification ensures it's you
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
                <Zap className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h4 className={`font-medium ${textClass} mb-1`}>Instant</h4>
                <p className={`text-xs ${textSecondaryClass}`}>
                  Attendance marked immediately
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg flex-shrink-0">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <h4 className={`font-medium ${textClass} mb-1`}>Time-Limited</h4>
                <p className={`text-xs ${textSecondaryClass}`}>
                  QR codes expire every 3 seconds
                </p>
              </div>
            </div>
          </div>

          {/* Tips */}
          <div className={`mt-4 p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
            <h4 className={`text-sm font-medium ${textClass} mb-2`}>Scanning Tips:</h4>
            <ul className={`text-xs ${textSecondaryClass} space-y-1`}>
              <li>• Hold your device steady and ensure good lighting</li>
              <li>• Position the QR code fully within the scanning frame</li>
              <li>• Keep the camera 6-12 inches away from the QR code</li>
              <li>• Make sure biometric verification is completed first</li>
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        {!scanSuccess && (
          <div className={`p-6 border-t ${borderClass} flex gap-3`}>
            <button
              onClick={handleClose}
              className={`flex-1 px-4 py-3 border rounded-lg hover:bg-gray-50 transition-colors ${
                darkMode 
                  ? 'border-gray-600 text-gray-300 hover:bg-gray-700' 
                  : 'border-gray-300 text-gray-700'
              }`}
            >
              Cancel
            </button>
            {isScanning && !error && (
              <button
                onClick={() => {
                  stopCamera();
                  setTimeout(() => startCamera(), 100);
                }}
                className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                disabled={cameraPermission === 'denied'}
              >
                <RefreshCw className="w-4 h-4" />
                Restart Camera
              </button>
            )}
          </div>
        )}

        {scanSuccess && (
          <div className="p-6 border-t border-gray-200">
            <button
              onClick={handleClose}
              className="w-full bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              Done
            </button>
          </div>
        )}
      </div>

      {/* Custom Animations */}
      <style>{`
        @keyframes scan-line {
          0% { top: 0%; }
          100% { top: 100%; }
        }
        
        @keyframes scale-in {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        
        @keyframes check {
          0% { transform: scale(0); }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
        
        .animate-scan-line {
          animation: scan-line 2s linear infinite;
        }
        
        .animate-scale-in {
          animation: scale-in 0.5s ease-out;
        }
        
        .animate-check {
          animation: check 0.6s ease-out;
        }
      `}</style>
    </div>
  );
};

export default QRScanner;