import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { attemptAPI } from '../utils/api';
import toast from 'react-hot-toast';

const StudentHistory = () => {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await attemptAPI.getMyAttempts();
        setAttempts(res.data.attempts);
      } catch { toast.error('Failed to load history'); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatTime = (s) => { const m = Math.floor(s/60); const sec = s%60; return `${m}m ${sec}s`; };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">My History 📋</h1>
        <p className="text-gray-400 mt-1">All your quiz attempts</p>
      </div>

      {/* Summary Stats */}
      {!loading && attempts.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Attempts', value: attempts.length, icon: '📝' },
            { label: 'Passed', value: attempts.filter(a => a.passed).length, icon: '✅' },
            { label: 'Failed', value: attempts.filter(a => !a.passed).length, icon: '❌' },
            { label: 'Avg Score', value: `${(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length).toFixed(1)}%`, icon: '📊' },
          ].map(({ label, value, icon }) => (
            <div key={label} className="card text-center">
              <span className="text-2xl">{icon}</span>
              <p className="text-2xl font-bold text-white mt-1">{value}</p>
              <p className="text-gray-400 text-sm">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Attempt List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-white/5" />)}
        </div>
      ) : attempts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-6xl mb-4">📋</p>
          <p className="text-gray-400 text-lg">No quiz attempts yet</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary mt-4">
            Start a Quiz 🚀
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {attempts.map((attempt, i) => (
            <motion.div
              key={attempt._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`card flex items-center gap-4 border ${
                attempt.passed ? 'border-emerald-500/20' : 'border-red-500/20'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${
                attempt.passed ? 'bg-emerald-500/20' : 'bg-red-500/20'
              }`}>
                {attempt.passed ? '✅' : '❌'}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-white truncate">{attempt.quiz?.title}</h3>
                <div className="flex gap-3 text-xs text-gray-400 mt-1 flex-wrap">
                  <span>{attempt.quiz?.category}</span>
                  <span>•</span>
                  <span>{formatDate(attempt.createdAt)}</span>
                  <span>•</span>
                  <span>⏱ {formatTime(attempt.timeTaken)}</span>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <p className={`text-2xl font-bold font-display ${attempt.passed ? 'text-emerald-400' : 'text-red-400'}`}>
                  {attempt.percentage.toFixed(0)}%
                </p>
                <p className="text-xs text-gray-400">{attempt.score}/{attempt.totalMarks} pts</p>
              </div>

              <button
                onClick={() => navigate(`/result/${attempt._id}`)}
                className="btn-secondary text-sm py-2 px-4 flex-shrink-0"
              >
                Review
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentHistory;
