import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  Video, 
  Users, 
  MessageCircle,
  Play,
  Pause,
  VolumeX,
  Volume2,
  AlertTriangle,
  TrendingUp,
  Award,
  Target,
  Loader
} from 'lucide-react';
import { studentService } from '../services/apiService';

const SESSION_DURATION = 900; // 15 minutes in seconds

const OnlinePollSystem = ({ session, onAttendanceUpdate }) => {
  const [currentPoll, setCurrentPoll] = useState(0); // index of current poll
  const [timeLeft, setTimeLeft] = useState(SESSION_DURATION); 
  const [pollAnswers, setPollAnswers] = useState(Array(5).fill(undefined)); // Always fixed size for easier logic
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [presenceTime, setPresenceTime] = useState(0);
  const [presencePercentage, setPresencePercentage] = useState(100);
  const [isTabActive, setIsTabActive] = useState(!document.hidden);
  const [showResults, setShowResults] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [attendanceMarked, setAttendanceMarked] = useState(null); // null=not checked, true/false after finished

  // This prevents multiple simultaneous API calls.
  const attendanceSentRef = useRef(false);

  // Poll questions for the session
  const pollQuestions = [
    {
      id: 1,
      question: "What is the primary purpose of a compiler in programming?",
      options: [
        "To execute programs directly",
        "To translate high-level code to machine code",
        "To debug programs",
        "To manage memory allocation"
      ],
      correct: 1,
      category: "Fundamentals"
    },
    {
      id: 2,
      question: "Which phase comes first in the compilation process?",
      options: [
        "Semantic Analysis",
        "Code Generation",
        "Lexical Analysis",
        "Code Optimization"
      ],
      correct: 2,
      category: "Compilation Phases"
    },
    {
      id: 3,
      question: "What does a parser do in compilation?",
      options: [
        "Generates machine code",
        "Checks syntax and builds parse tree",
        "Optimizes code performance",
        "Manages variable declarations"
      ],
      correct: 1,
      category: "Parser"
    },
    {
      id: 4,
      question: "Which data structure is commonly used for implementing a symbol table?",
      options: [
        "Array",
        "Stack",
        "Hash Table",
        "Queue"
      ],
      correct: 2,
      category: "Data Structures"
    },
    {
      id: 5,
      question: "What is the purpose of semantic analysis in compilation?",
      options: [
        "Check syntax errors only",
        "Generate intermediate code",
        "Check meaning and type compatibility",
        "Optimize final code output"
      ],
      correct: 2,
      category: "Semantic Analysis"
    }
  ];

  // Track tab visibility for presence detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabActive(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Timer countdown and presence calculation
  useEffect(() => {
    if (showResults) return; // Stop timer if showing results
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) {
          clearInterval(timer);
          handleSessionEnd();
          return 0;
        }
        return prev - 1;
      });
      if (isTabActive) {
        setPresenceTime(prev => (prev < SESSION_DURATION ? prev + 1 : prev));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isTabActive, showResults]);

  // Calculate presence percentage
  useEffect(() => {
    const elapsed = SESSION_DURATION - timeLeft;
    // Only count presence for elapsed period; zero if never focused. Clamp at 100 for rounding.
    const percentage = elapsed > 0 ? Math.min((presenceTime / elapsed) * 100, 100) : 100;
    setPresencePercentage(percentage);
  }, [presenceTime, timeLeft]);

  // Memoize correct answer calculation
  const getCorrectAnswersCount = useCallback(() => {
    return pollAnswers.reduce((sum, ans, index) => (
      typeof ans === 'number' && ans === pollQuestions[index].correct
        ? sum + 1
        : sum
    ), 0);
  }, [pollAnswers, pollQuestions]);

  const correctAnswers = getCorrectAnswersCount();
  const attendanceEligible = presencePercentage >= 85 && correctAnswers >= 3;

  // Used for UI for "Polls Answered"
  const answeredPollsCount = pollAnswers.filter(a => typeof a === 'number').length;

  // --- Poll and Attendance logic ---

  // Handle session end (timeout or last question answered)
  const handleSessionEnd = useCallback(async () => {
    if (showResults) return;
    setShowResults(true);
    await evaluateAndSendAttendance();
  }, [showResults]);

  // Handle answer submission
  const handleAnswerSubmit = async (answerIndex) => {
    // Do not allow answer if already submitted for this poll, or submitting, or finished.
    if (typeof pollAnswers[currentPoll] === 'number' || showResults || submitting) return;
    
    setPollAnswers((prev) => {
      // new with filled value for the current question
      const next = prev.slice();
      next[currentPoll] = answerIndex;
      return next;
    });

    if (currentPoll < pollQuestions.length - 1) {
      setCurrentPoll((prev) => prev + 1);
    } else {
      // Last poll - finish
      setShowResults(true);
      await evaluateAndSendAttendance(); // guarantee called immediately after last answer
    }
  };

  // Evaluate and call API to mark attendance if eligible.
  // Will run only ONCE per finish.
  const evaluateAndSendAttendance = useCallback(async () => {
    if (attendanceSentRef.current) return; // prevent double submission
    attendanceSentRef.current = true;
    setSubmitting(true);

    const correctAnswersNow = getCorrectAnswersCount();
    const presenceScore = presencePercentage;
    const pollsAnswered = pollAnswers.filter(a => typeof a === 'number').length;

    const eligible = presenceScore >= 85 && correctAnswersNow >= 3;

    setAttendanceMarked(eligible);

    let apiResult = null;

    try {
      // Real API call to mark attendance and record poll answers
      apiResult = await studentService.markOnlineAttendance(session.id, {
        presencePercentage: presenceScore,
        pollsAnswered,
        pollsCorrect: correctAnswersNow,
        answers: pollAnswers, // include answers for grading/debug
      });
      if (onAttendanceUpdate) {
        onAttendanceUpdate(eligible ? 1 : 0, apiResult); // Pass result as arg 2 for more flexibility
      }
    } catch (error) {
      console.error('Failed to mark attendance:', error);
      if (onAttendanceUpdate) onAttendanceUpdate(0);
    } finally {
      setSubmitting(false);
    }
  }, [
    getCorrectAnswersCount,
    pollAnswers,
    presencePercentage,
    session.id,
    onAttendanceUpdate
  ]);

  // Re-run attendance logic when results shown, unless already submitted.
  useEffect(() => {
    if (showResults) evaluateAndSendAttendance();
    // Only run once per showResults toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showResults]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Main render ---

  if (showResults) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl p-6 shadow-lg">
          <h2 className="text-2xl font-bold mb-2">Session Complete!</h2>
          <p className="text-blue-100">
            {session.subjectName} • Online Session
          </p>
        </div>
        {/* Results Summary */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-center mb-6">
            {(attendanceMarked ?? attendanceEligible) ? (
              <>
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-green-600 mb-2">Attendance Marked!</h3>
                <p className="text-gray-600">
                  You've successfully completed all requirements
                </p>
              </>
            ) : (
              <>
                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircle className="w-12 h-12 text-red-600" />
                </div>
                <h3 className="text-2xl font-bold text-red-600 mb-2">Requirements Not Met</h3>
                <p className="text-gray-600">
                  You need 85% presence and 3 correct answers
                </p>
              </>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className={`p-4 rounded-lg ${presencePercentage >= 85 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border`}>
              <div className="flex items-center gap-3">
                <Users className={`w-6 h-6 ${presencePercentage >= 85 ? 'text-green-600' : 'text-red-600'}`} />
                <div>
                  <p className={`text-sm ${presencePercentage >= 85 ? 'text-green-600' : 'text-red-600'}`}>
                    Presence Score
                  </p>
                  <p className={`text-2xl font-bold ${presencePercentage >= 85 ? 'text-green-800' : 'text-red-800'}`}>
                    {presencePercentage.toFixed(1)}%
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {presencePercentage >= 85 ? '✓ Requirement met' : '✗ Need 85% or more'}
              </p>
            </div>

            <div className={`p-4 rounded-lg ${correctAnswers >= 3 ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200'} border`}>
              <div className="flex items-center gap-3">
                <Target className={`w-6 h-6 ${correctAnswers >= 3 ? 'text-blue-600' : 'text-red-600'}`} />
                <div>
                  <p className={`text-sm ${correctAnswers >= 3 ? 'text-blue-600' : 'text-red-600'}`}>
                    Correct Answers
                  </p>
                  <p className={`text-2xl font-bold ${correctAnswers >= 3 ? 'text-blue-800' : 'text-red-800'}`}>
                    {correctAnswers}/5
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {correctAnswers >= 3 ? '✓ Requirement met' : '✗ Need 3 or more correct'}
              </p>
            </div>

            <div className={`p-4 rounded-lg ${(attendanceMarked ?? attendanceEligible) ? 'bg-purple-50 border-purple-200' : 'bg-gray-50 border-gray-200'} border`}>
              <div className="flex items-center gap-3">
                <Award className={`w-6 h-6 ${(attendanceMarked ?? attendanceEligible) ? 'text-purple-600' : 'text-gray-600'}`} />
                <div>
                  <p className={`text-sm ${(attendanceMarked ?? attendanceEligible) ? 'text-purple-600' : 'text-gray-600'}`}>
                    Attendance Status
                  </p>
                  <p className={`text-2xl font-bold ${(attendanceMarked ?? attendanceEligible) ? 'text-purple-800' : 'text-gray-800'}`}>
                    {(attendanceMarked ?? attendanceEligible) ? 'Marked' : 'Not Marked'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-600 mt-2">
                {(attendanceMarked ?? attendanceEligible) ? '✓ Successfully recorded' : '✗ Requirements not met'}
              </p>
            </div>
          </div>

          {/* Poll Results */}
          <div className="border-t border-gray-200 pt-6">
            <h4 className="font-semibold text-gray-900 mb-4">Your Answers:</h4>
            <div className="space-y-3">
              {pollQuestions.map((question, index) => {
                const userAnswer = pollAnswers[index];
                const isCorrect = userAnswer === question.correct;
                return (
                  <div key={question.id} className={`p-4 rounded-lg border ${
                    isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                  }`}>
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 mb-2">
                          Q{index + 1}: {question.question}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-gray-600">Your answer: </span>
                            <span className={isCorrect ? 'text-green-700 font-medium' : 'text-red-700 font-medium'}>
                              {typeof userAnswer === 'number' ? question.options[userAnswer] : 'Not answered'}
                            </span>
                          </div>
                          {!isCorrect && (
                            <div>
                              <span className="text-gray-600">Correct answer: </span>
                              <span className="text-green-700 font-medium">
                                {question.options[question.correct]}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Feedback Message */}
          <div className={`mt-6 p-4 rounded-lg ${
            (attendanceMarked ?? attendanceEligible) ? 'bg-green-100 border-green-300' : 'bg-yellow-100 border-yellow-300'
          } border`}>
            <p className={`text-sm ${(attendanceMarked ?? attendanceEligible) ? 'text-green-800' : 'text-yellow-800'}`}>
              {(attendanceMarked ?? attendanceEligible) ? (
                <>
                  <strong>Congratulations!</strong> Your attendance has been successfully recorded. 
                  You maintained {presencePercentage.toFixed(1)}% presence and answered {correctAnswers} out of 5 questions correctly.
                </>
              ) : (
                <>
                  <strong>Attendance Not Marked.</strong> You need at least 85% presence time and 3 correct poll answers. 
                  {presencePercentage < 85 && ` Your presence was ${presencePercentage.toFixed(1)}% (need 85%).`}
                  {correctAnswers < 3 && ` You answered ${correctAnswers} correctly (need 3).`}
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Main Poll View
  return (
    <div className="space-y-6">
      {/* Video Call Interface */}
      <div className="bg-black rounded-xl overflow-hidden shadow-2xl">
        <div className="relative aspect-video bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
          {isVideoOn ? (
            <div className="text-center text-white">
              <Video className="w-20 h-20 mx-auto mb-4 text-gray-400" />
              <p className="text-2xl font-semibold">{session.subjectName}</p>
              <p className="text-gray-300 mt-2">Live Online Session</p>
              {!isTabActive && (
                <div className="mt-4 bg-yellow-900/50 border border-yellow-600 rounded-lg p-3 max-w-md mx-auto">
                  <AlertTriangle className="w-5 h-5 text-yellow-400 inline mr-2" />
                  <span className="text-yellow-200 text-sm">
                    Tab inactive - Presence not being counted!
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-white">
              <div className="w-20 h-20 mx-auto mb-4 bg-gray-600 rounded-full flex items-center justify-center">
                <Users className="w-10 h-10" />
              </div>
              <p className="text-xl font-semibold">Camera Off</p>
            </div>
          )}

          {/* Video Controls */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
            <button
              onClick={() => setIsVideoOn((v) => !v)}
              className={`p-4 rounded-full ${isVideoOn ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'} text-white transition-colors shadow-lg`}
            >
              {isVideoOn ? <Video className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
            </button>
            <button
              onClick={() => setIsMuted((m) => !m)}
              className={`p-4 rounded-full ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-600 hover:bg-gray-700'} text-white transition-colors shadow-lg`}
            >
              {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </button>
          </div>

          {/* Presence Indicator */}
          {isTabActive ? (
            <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 shadow-lg">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              Active
            </div>
          ) : (
            <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 shadow-lg">
              <div className="w-2 h-2 bg-white rounded-full"></div>
              Inactive
            </div>
          )}
        </div>
      </div>

      {/* Session Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">Time Left</p>
              <p className="font-bold text-lg text-gray-900">{formatTime(timeLeft)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm text-gray-600">Presence</p>
              <p className="font-bold text-lg text-gray-900">{presencePercentage.toFixed(1)}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <MessageCircle className="w-5 h-5 text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">Polls Answered</p>
              <p className="font-bold text-lg text-gray-900">{answeredPollsCount}/{pollQuestions.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-yellow-600" />
            <div>
              <p className="text-sm text-gray-600">Correct</p>
              <p className="font-bold text-lg text-gray-900">{correctAnswers}/{pollQuestions.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Current Poll Question */}
      {currentPoll < pollQuestions.length && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium">
                  {pollQuestions[currentPoll].category}
                </span>
                <h3 className="text-lg font-semibold text-gray-900 mt-2">
                  Question {currentPoll + 1} of {pollQuestions.length}
                </h3>
              </div>
              <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                Active Poll
              </span>
            </div>
            <p className="text-gray-700 text-xl mb-6">
              {pollQuestions[currentPoll].question}
            </p>
          </div>

          <div className="grid gap-3">
            {pollQuestions[currentPoll].options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSubmit(index)}
                className="text-left p-5 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
                disabled={typeof pollAnswers[currentPoll] === 'number' || submitting || showResults}
                aria-disabled={typeof pollAnswers[currentPoll] === 'number' || submitting || showResults}
              >
                <div className="flex items-center gap-4">
                  <span className="w-10 h-10 bg-gray-100 group-hover:bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium group-hover:text-blue-600 transition-colors">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="text-gray-900 font-medium">{option}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Progress Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Progress</span>
              <span>{currentPoll + 1} / {pollQuestions.length}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentPoll + 1) / pollQuestions.length) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* Requirements Info */}
      <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-5">
        <div className="flex gap-4">
          <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0" />
          <div>
            <h4 className="font-semibold text-yellow-900 mb-2">Attendance Requirements</h4>
            <ul className="text-sm text-yellow-800 space-y-1">
              <li className="flex items-center gap-2">
                <span className={presencePercentage >= 85 ? 'text-green-600' : 'text-yellow-600'}>
                  {presencePercentage >= 85 ? '✓' : '○'}
                </span>
                Maintain 85% or more presence (Current: {presencePercentage.toFixed(1)}%)
              </li>
              <li className="flex items-center gap-2">
                <span className={correctAnswers >= 3 ? 'text-green-600' : 'text-yellow-600'}>
                  {correctAnswers >= 3 ? '✓' : '○'}
                </span>
                Answer at least 3 poll questions correctly (Current: {correctAnswers})
              </li>
              <li className="flex items-center gap-2">
                <span className="text-yellow-600">!</span>
                Keep this tab active and in focus for presence tracking
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnlinePollSystem;