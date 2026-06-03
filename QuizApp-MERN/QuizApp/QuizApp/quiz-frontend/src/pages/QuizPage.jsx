import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { attemptAPI, quizAPI } from '../utils/api';
import toast from 'react-hot-toast';

const QuizPage = () => {
  const { id: quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [questionTimings, setQuestionTimings] = useState({});

  const timerRef = useRef(null);
  const tabSwitchRef = useRef(0);

  // Tab switch detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && attempt) {
        tabSwitchRef.current += 1;
        setTabSwitchCount(tabSwitchRef.current);
        toast.error(`⚠️ Tab switch detected! (${tabSwitchRef.current} time${tabSwitchRef.current > 1 ? 's' : ''})`, { duration: 4000 });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [attempt]);

  // Disable right-click and keyboard shortcuts
  useEffect(() => {
    const prevent = (e) => e.preventDefault();
    const preventKeys = (e) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'u', 's'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', prevent);
    document.addEventListener('keydown', preventKeys);
    return () => {
      document.removeEventListener('contextmenu', prevent);
      document.removeEventListener('keydown', preventKeys);
    };
  }, []);

  // Start quiz
  useEffect(() => {
    const startQuiz = async () => {
      try {
        const quizRes = await quizAPI.getById(quizId);
        setQuiz(quizRes.data.quiz);

        const attemptRes = await attemptAPI.start(quizId);
        setAttempt(attemptRes.data.attempt);
        setTimeRemaining(attemptRes.data.timeRemaining);

        // Restore any existing answers
        const existingAnswers = {};
        attemptRes.data.attempt.answers.forEach(a => {
          if (a.selectedAnswer !== -1) {
            existingAnswers[a.question._id || a.question] = a.selectedAnswer;
          }
        });
        setAnswers(existingAnswers);
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to start quiz';
        toast.error(msg);
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    startQuiz();
  }, [quizId]);

  // Timer countdown
  useEffect(() => {
    if (timeRemaining <= 0 || !attempt) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [attempt]);

  const handleAutoSubmit = useCallback(async () => {
    if (submitting) return;
    toast.error('⏰ Time is up! Auto-submitting...', { duration: 3000 });
    await handleSubmit(true);
  }, [submitting]);

  const handleAnswer = async (questionId, answerIndex) => {
    const timeTaken = Math.floor((Date.now() - questionStartTime) / 1000);
    setAnswers(prev => ({ ...prev, [questionId]: answerIndex }));
    setQuestionTimings(prev => ({ ...prev, [questionId]: timeTaken }));

    try {
      await attemptAPI.saveAnswer(attempt._id, {
        questionId,
        selectedAnswer: answerIndex,
        timeTaken
      });
    } catch {
      // Silent fail - answer is stored in state
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setQuestionStartTime(Date.now());
    }
  };

  const handlePrevQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setQuestionStartTime(Date.now());
    }
  };

  const handleSubmit = async (auto = false) => {
    if (submitting) return;
    setSubmitting(true);
    clearInterval(timerRef.current);

    try {
      const res = await attemptAPI.submit(attempt._id, { tabSwitchCount: tabSwitchRef.current });
      toast.success('Quiz submitted!');
      navigate(`/result/${attempt._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-600/30 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading quiz...</p>
        </div>
      </div>
    );
  }

  const questions = attempt?.answers || [];
  const currentAnswer = attempt?.answers[currentIndex];
  const currentQuestion = currentAnswer?.question;
  const selectedAnswer = answers[currentQuestion?._id];
  const answeredCount = Object.keys(answers).length;

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const timerClass = timeRemaining < 60 ? 'timer-critical' : timeRemaining < 180 ? 'timer-warning' : 'timer-ok';
  const progressPercent = ((answeredCount) / questions.length) * 100;
  const timePercent = quiz ? (timeRemaining / (quiz.duration * 60)) * 100 : 100;

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col" style={{ userSelect: 'none' }}>
      {/* Top Bar */}
      <div className="glass-dark border-b border-white/10 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
        <div>
          <h1 className="font-display font-bold text-white text-lg truncate max-w-xs">{quiz?.title}</h1>
          <p className="text-gray-400 text-sm">{answeredCount}/{questions.length} answered</p>
        </div>

        {/* Timer */}
        <div className={`flex items-center gap-2 font-mono text-2xl font-bold ${timerClass}`}>
          <span>⏱</span>
          <span>{formatTime(timeRemaining)}</span>
        </div>

        {tabSwitchCount > 0 && (
          <div className="glass border border-red-500/30 px-3 py-1 rounded-lg text-red-400 text-sm">
            ⚠️ {tabSwitchCount} tab switch{tabSwitchCount > 1 ? 'es' : ''}
          </div>
        )}
      </div>

      {/* Timer Progress Bar */}
      <div className="h-1 bg-gray-800">
        <div
          className={`h-full progress-bar transition-all ${timeRemaining < 60 ? 'bg-red-500' : timeRemaining < 180 ? 'bg-amber-500' : 'bg-primary-500'}`}
          style={{ width: `${timePercent}%` }}
        />
      </div>

      <div className="flex-1 flex flex-col lg:flex-row max-w-6xl mx-auto w-full p-4 lg:p-6 gap-6">
        {/* Main Question Area */}
        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="card h-full"
            >
              {/* Question Header */}
              <div className="flex items-center gap-3 mb-6">
                <span className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center font-bold text-white text-sm flex-shrink-0">
                  {currentIndex + 1}
                </span>
                <span className="text-gray-400 text-sm">of {questions.length} questions</span>
                {currentQuestion?.difficulty && (
                  <span className={`badge-${currentQuestion.difficulty} ml-auto`}>
                    {currentQuestion.difficulty}
                  </span>
                )}
              </div>

              {/* Question Text */}
              <h2 className="text-white text-xl font-semibold mb-8 leading-relaxed">
                {currentQuestion?.questionText}
              </h2>

              {/* Options */}
              <div className="space-y-3">
                {currentQuestion?.options?.map((option, idx) => (
                  <motion.button
                    key={idx}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleAnswer(currentQuestion._id, idx)}
                    className={`option-btn ${selectedAnswer === idx ? 'selected' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 border
                        ${selectedAnswer === idx
                          ? 'bg-primary-600 border-primary-500 text-white'
                          : 'bg-white/5 border-white/20 text-gray-400'
                        }`}>
                        {['A', 'B', 'C', 'D'][idx]}
                      </span>
                      <span>{option}</span>
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
                <button
                  onClick={handlePrevQuestion}
                  disabled={currentIndex === 0}
                  className="btn-secondary disabled:opacity-30"
                >
                  ← Previous
                </button>

                <div className="flex gap-3">
                  {currentIndex < questions.length - 1 ? (
                    <button onClick={handleNextQuestion} className="btn-primary">
                      Next →
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowConfirm(true)}
                      disabled={submitting}
                      className="btn-primary bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25"
                    >
                      {submitting ? 'Submitting...' : '✅ Submit Quiz'}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sidebar - Question Navigator */}
        <div className="lg:w-64 flex-shrink-0">
          <div className="card sticky top-24">
            <h3 className="font-semibold text-white mb-4">Question Navigator</h3>

            {/* Progress */}
            <div className="mb-4">
              <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                <span>{answeredCount} answered</span>
                <span>{questions.length - answeredCount} remaining</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-5 gap-1.5 mb-6">
              {questions.map((ans, i) => {
                const qId = ans.question?._id;
                const isAnswered = qId && answers[qId] !== undefined;
                const isCurrent = i === currentIndex;
                return (
                  <button
                    key={i}
                    onClick={() => { setCurrentIndex(i); setQuestionStartTime(Date.now()); }}
                    className={`w-full aspect-square rounded-lg text-xs font-bold transition-all ${
                      isCurrent
                        ? 'bg-primary-600 text-white ring-2 ring-primary-400'
                        : isAnswered
                        ? 'bg-emerald-600/40 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="space-y-1.5 text-xs text-gray-400 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-primary-600 rounded" />
                <span>Current</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-emerald-600/40 border border-emerald-500/30 rounded" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-white/5 rounded" />
                <span>Not answered</span>
              </div>
            </div>

            <button
              onClick={() => setShowConfirm(true)}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-all"
            >
              Submit Quiz
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Submit Modal */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-8 max-w-md w-full border border-white/20"
            >
              <h3 className="font-display text-2xl font-bold text-white mb-2">Submit Quiz?</h3>
              <p className="text-gray-400 mb-6">
                You've answered <strong className="text-white">{answeredCount}</strong> of <strong className="text-white">{questions.length}</strong> questions.
                {questions.length - answeredCount > 0 && (
                  <span className="text-amber-400"> {questions.length - answeredCount} unanswered.</span>
                )}
              </p>

              <div className="glass rounded-xl p-4 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Time remaining</span>
                  <span className={`font-mono font-bold ${timerClass}`}>{formatTime(timeRemaining)}</span>
                </div>
                {tabSwitchCount > 0 && (
                  <div className="flex justify-between text-sm mt-2">
                    <span className="text-gray-400">Tab switches</span>
                    <span className="text-red-400 font-bold">{tabSwitchCount}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowConfirm(false)} className="btn-secondary flex-1">
                  Continue
                </button>
                <button
                  onClick={() => { setShowConfirm(false); handleSubmit(); }}
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-all"
                >
                  {submitting ? 'Submitting...' : 'Submit ✅'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default QuizPage;
