import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { quizAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const CATEGORIES = ['All', 'General Knowledge', 'Science', 'Mathematics', 'History', 'Technology', 'Sports', 'Geography', 'Literature', 'Other'];
const DIFFICULTIES = ['All', 'easy', 'medium', 'hard'];

const StatCard = ({ label, value, icon, color }) => (
  <motion.div whileHover={{ y: -2 }} className="card">
    <div className="flex items-center justify-between mb-3">
      <span className="text-2xl">{icon}</span>
      <span className={`text-3xl font-bold font-display ${color}`}>{value}</span>
    </div>
    <p className="text-gray-400 text-sm">{label}</p>
  </motion.div>
);

const QuizCard = ({ quiz, onAttempt }) => {
  const diffClass = { easy: 'badge-easy', medium: 'badge-medium', hard: 'badge-hard' }[quiz.difficulty] || 'badge-medium';
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`card border transition-all duration-300 ${
        quiz.attempted
          ? 'border-emerald-500/20 bg-emerald-500/5'
          : 'border-white/10 hover:border-primary-500/30 hover:bg-white/8'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex gap-2 flex-wrap">
          <span className={diffClass}>{quiz.difficulty}</span>
          <span className="badge bg-gray-700/50 text-gray-300 border border-gray-600/30">
            {quiz.category}
          </span>
        </div>
        {quiz.attempted && <span className="text-emerald-400 text-sm font-semibold">✓ Done</span>}
      </div>

      <h3 className="font-display font-bold text-white text-lg mb-2 line-clamp-2">{quiz.title}</h3>
      {quiz.description && <p className="text-gray-400 text-sm mb-4 line-clamp-2">{quiz.description}</p>}

      <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
        <span>📝 {quiz.questions?.length || 0} questions</span>
        <span>⏱ {quiz.duration} min</span>
        <span>👥 {quiz.totalAttempts} attempts</span>
      </div>

      <button
        onClick={() => onAttempt(quiz._id)}
        disabled={quiz.attempted}
        className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
          quiz.attempted
            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 cursor-not-allowed'
            : 'btn-primary'
        }`}
      >
        {quiz.attempted ? '✓ Already Attempted' : '🚀 Start Quiz'}
      </button>
    </motion.div>
  );
};

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ category: 'All', difficulty: 'All', search: '' });

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const res = await quizAPI.getAll();
      setQuizzes(res.data.quizzes);
    } catch {
      toast.error('Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleAttempt = async (quizId) => {
    navigate(`/quiz/${quizId}`);
  };

  const filtered = quizzes.filter(q => {
    const catMatch = filters.category === 'All' || q.category === filters.category;
    const diffMatch = filters.difficulty === 'All' || q.difficulty === filters.difficulty;
    const searchMatch = !filters.search || q.title.toLowerCase().includes(filters.search.toLowerCase());
    return catMatch && diffMatch && searchMatch;
  });

  const attempted = quizzes.filter(q => q.attempted).length;
  const avgScore = user?.averageScore || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Hey, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-400 mt-1">Ready to test your knowledge today?</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Score" value={user?.totalScore || 0} icon="⭐" color="text-amber-400" />
        <StatCard label="Quizzes Done" value={user?.quizzesAttempted || 0} icon="📝" color="text-primary-400" />
        <StatCard label="Available" value={quizzes.length - attempted} icon="🎯" color="text-emerald-400" />
        <StatCard label="Avg Score" value={`${avgScore}%`} icon="📊" color="text-accent-400" />
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-4 space-y-4">
        <input
          type="text"
          placeholder="🔍 Search quizzes..."
          value={filters.search}
          onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
          className="input-field"
        />
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setFilters(p => ({ ...p, category: cat }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filters.category === cat
                  ? 'bg-primary-600 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {DIFFICULTIES.map(d => (
            <button
              key={d}
              onClick={() => setFilters(p => ({ ...p, difficulty: d }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
                filters.difficulty === d
                  ? 'bg-primary-600 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Quiz Grid */}
      <div>
        <h2 className="font-display text-xl font-bold text-white mb-4">
          Available Quizzes <span className="text-gray-500 text-base font-normal">({filtered.length})</span>
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card animate-pulse h-52 bg-white/5" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-6xl mb-4">🔍</p>
            <p className="text-gray-400 text-lg">No quizzes found matching your filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((quiz, i) => (
              <motion.div
                key={quiz._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <QuizCard quiz={quiz} onAttempt={handleAttempt} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
