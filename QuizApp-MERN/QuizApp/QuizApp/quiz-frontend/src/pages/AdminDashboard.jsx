import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { quizAPI, authAPI } from '../utils/api';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ quizzes: 0, published: 0, students: 0, attempts: 0 });
  const [recentQuizzes, setRecentQuizzes] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [quizzesRes, studentsRes] = await Promise.all([
        quizAPI.getAll(),
        authAPI.getStudents()
      ]);

      const quizzes = quizzesRes.data.quizzes;
      const studs = studentsRes.data.students;
      const totalAttempts = quizzes.reduce((s, q) => s + q.totalAttempts, 0);

      setStats({
        quizzes: quizzes.length,
        published: quizzes.filter(q => q.isPublished).length,
        students: studs.length,
        attempts: totalAttempts
      });
      setRecentQuizzes(quizzes.slice(0, 5));
      setStudents(studs.slice(0, 5));
    } catch { toast.error('Failed to load dashboard data'); }
    finally { setLoading(false); }
  };

  const statCards = [
    { label: 'Total Quizzes', value: stats.quizzes, icon: '📝', color: 'text-primary-400', bg: 'bg-primary-500/10 border-primary-500/20' },
    { label: 'Published', value: stats.published, icon: '✅', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Students', value: stats.students, icon: '👨‍🎓', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20' },
    { label: 'Total Attempts', value: stats.attempts, icon: '🎯', color: 'text-accent-400', bg: 'bg-accent-500/10 border-accent-500/20' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400 mt-1">Manage your quizzes and students</p>
        </div>
        <button onClick={() => navigate('/admin/quizzes')} className="btn-primary">
          + Create Quiz
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon, color, bg }) => (
          <motion.div whileHover={{ y: -2 }} key={label} className={`card border ${bg}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-3xl">{icon}</span>
              <span className={`text-4xl font-bold font-display ${color}`}>{loading ? '...' : value}</span>
            </div>
            <p className="text-gray-400 text-sm">{label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Quizzes */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-white">Recent Quizzes</h2>
            <button onClick={() => navigate('/admin/quizzes')} className="text-primary-400 text-sm hover:text-primary-300">
              View all →
            </button>
          </div>
          <div className="space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => <div key={i} className="h-14 bg-white/5 rounded-lg animate-pulse" />)
            ) : recentQuizzes.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No quizzes yet</p>
            ) : (
              recentQuizzes.map(quiz => (
                <div key={quiz._id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm truncate">{quiz.title}</p>
                    <p className="text-gray-400 text-xs">{quiz.questions?.length} questions • {quiz.totalAttempts} attempts</p>
                  </div>
                  <span className={`ml-3 text-xs px-2.5 py-1 rounded-full font-semibold ${
                    quiz.isPublished ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {quiz.isPublished ? 'Live' : 'Draft'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Students */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-white">Top Students</h2>
          </div>
          <div className="space-y-3">
            {loading ? (
              [...Array(3)].map((_, i) => <div key={i} className="h-14 bg-white/5 rounded-lg animate-pulse" />)
            ) : students.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No students yet</p>
            ) : (
              students.map((student, i) => (
                <div key={student._id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                  <span className="text-lg w-8 text-center">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}
                  </span>
                  <div className="w-9 h-9 bg-gradient-to-br from-primary-600 to-accent-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {student.name?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm truncate">{student.name}</p>
                    <p className="text-gray-400 text-xs">{student.quizzesAttempted} quizzes</p>
                  </div>
                  <span className="text-amber-400 font-bold text-sm">{student.totalScore} pts</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
