import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { attemptAPI } from '../utils/api';
import toast from 'react-hot-toast';

const ResultPage = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const res = await attemptAPI.getResult(attemptId);
        setResult(res.data);
      } catch {
        toast.error('Failed to load result');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [attemptId]);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-12 h-12 border-4 border-primary-600/30 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );

  const { attempt, rank } = result;
  if (!result) {
  return (
    <div className="text-center text-red-400 py-10">
      ❌ Failed to load result. Please try again.
    </div>
  );
}
  const { score, totalMarks, percentage, passed, timeTaken, accuracy } = attempt;
  const correctCount = attempt.answers.filter(a => a.isCorrect).length;
  const wrongCount = attempt.answers.filter(a => !a.isCorrect && a.selectedAnswer !== -1).length;
  const unanswered = attempt.answers.filter(a => a.selectedAnswer === -1).length;

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  const circlePercent = Math.min(percentage, 100);
  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference - (circlePercent / 100) * circumference;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Result Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`card text-center p-10 border ${passed ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}
      >
        <div className="text-6xl mb-4">{passed ? '🎉' : '💪'}</div>
        <h1 className="font-display text-4xl font-bold text-white mb-2">
          {passed ? 'Congratulations!' : 'Keep Practicing!'}
        </h1>
        <p className="text-gray-400 mb-8">
          {attempt.quiz?.title}
        </p>

        {/* Score Circle */}
        <div className="flex justify-center mb-8">
          <div className="relative w-36 h-36">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="54" fill="none"
                stroke={passed ? '#10b981' : '#ef4444'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold font-display text-white">{percentage.toFixed(0)}%</span>
              <span className="text-xs text-gray-400">Score</span>
            </div>
          </div>
        </div>

        <div className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold ${
          passed ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                 : 'bg-red-500/20 text-red-400 border border-red-500/30'
        }`}>
          {passed ? '✅ PASSED' : '❌ FAILED'}
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Score', value: `${score}/${totalMarks}`, icon: '⭐', color: 'text-amber-400' },
          { label: 'Correct', value: correctCount, icon: '✅', color: 'text-emerald-400' },
          { label: 'Wrong', value: wrongCount, icon: '❌', color: 'text-red-400' },
          { label: 'Skipped', value: unanswered, icon: '⏭', color: 'text-gray-400' },
          { label: 'Accuracy', value: `${accuracy}%`, icon: '🎯', color: 'text-primary-400' },
          { label: 'Time Taken', value: formatTime(timeTaken), icon: '⏱', color: 'text-cyan-400' },
          { label: 'Tab Switches', value: attempt.tabSwitchCount || 0, icon: '⚠️', color: 'text-amber-400' },
          { label: 'Your Rank', value: rank ? `#${rank}` : 'N/A', icon: '🏆', color: 'text-accent-400' },
        ].map(({ label, value, icon, color }) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card text-center"
          >
            <span className="text-2xl mb-2 block">{icon}</span>
            <p className={`text-2xl font-bold font-display ${color}`}>{value}</p>
            <p className="text-gray-400 text-xs mt-1">{label}</p>
          </motion.div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 flex-wrap">
        <button onClick={() => navigate('/dashboard')} className="btn-primary">
          🏠 Back to Dashboard
        </button>
        <button onClick={() => navigate('/leaderboard')} className="btn-secondary">
          🏆 View Leaderboard
        </button>
        <button
          onClick={() => setShowAnswers(!showAnswers)}
          className="btn-secondary"
        >
          {showAnswers ? '🙈 Hide Answers' : '📖 Review Answers'}
        </button>
      </div>

      {/* Answer Review */}
      {showAnswers && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="space-y-4"
        >
          <h2 className="font-display text-2xl font-bold text-white">Answer Review</h2>
          {attempt.answers.map((ans, i) => {
            const q = ans.question;
            if (!q) return null;
            const isSkipped = ans.selectedAnswer === -1;

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className={`card border ${
                  isSkipped ? 'border-gray-600/30' :
                  ans.isCorrect ? 'border-emerald-500/30 bg-emerald-500/5' :
                  'border-red-500/20 bg-red-500/5'
                }`}
              >
                <div className="flex items-start gap-3 mb-4">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    isSkipped ? 'bg-gray-600/40 text-gray-400' :
                    ans.isCorrect ? 'bg-emerald-600/40 text-emerald-400' : 'bg-red-600/40 text-red-400'
                  }`}>
                    {i + 1}
                  </span>
                  <h3 className="text-white font-medium">{q.questionText}</h3>
                  <span className={`ml-auto text-lg flex-shrink-0 ${isSkipped ? '' : ans.isCorrect ? '✅' : '❌'}`}>
                    {isSkipped ? '⏭' : ans.isCorrect ? '✅' : '❌'}
                  </span>
                </div>

                <div className="space-y-2 ml-11">
                  {q.options?.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg text-sm ${
                        idx === q.correctAnswer
                          ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                          : idx === ans.selectedAnswer && !ans.isCorrect
                          ? 'bg-red-500/20 border border-red-500/40 text-red-300'
                          : 'bg-white/5 text-gray-400'
                      }`}
                    >
                      <span className="font-bold mr-2">{['A', 'B', 'C', 'D'][idx]}.</span>
                      {opt}
                      {idx === q.correctAnswer && <span className="ml-2 text-emerald-400">✓ Correct</span>}
                      {idx === ans.selectedAnswer && !ans.isCorrect && <span className="ml-2 text-red-400">✗ Your answer</span>}
                    </div>
                  ))}
                  {q.explanation && (
                    <div className="p-3 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-300 text-sm mt-2">
                      💡 <strong>Explanation:</strong> {q.explanation}
                    </div>
                  )}
                  {ans.timeTaken > 0 && (
                    <p className="text-xs text-gray-500">Time taken: {ans.timeTaken}s</p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default ResultPage;
