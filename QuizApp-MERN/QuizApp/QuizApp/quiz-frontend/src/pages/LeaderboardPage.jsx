import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { leaderboardAPI, quizAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const RankBadge = ({ rank }) => {
  if (rank === 1) return <span className="text-2xl">🥇</span>;
  if (rank === 2) return <span className="text-2xl">🥈</span>;
  if (rank === 3) return <span className="text-2xl">🥉</span>;
  return <span className="text-gray-400 font-bold font-mono">#{rank}</span>;
};

const LeaderboardPage = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('global');
  const [global, setGlobal] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState('');
  const [quizLeaderboard, setQuizLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGlobal();
    fetchQuizzes();
  }, []);

  useEffect(() => {
    if (selectedQuiz) fetchQuizLeaderboard(selectedQuiz);
  }, [selectedQuiz]);

  const fetchGlobal = async () => {
    try {
      const res = await leaderboardAPI.getGlobal();
      setGlobal(res.data.leaderboard);
    } catch { toast.error('Failed to load leaderboard'); }
    finally { setLoading(false); }
  };

  const fetchQuizzes = async () => {
    try {
      const res = await quizAPI.getAll();
      const attempted = res.data.quizzes.filter(q => q.attempted);
      setQuizzes(attempted);
      if (attempted.length > 0) setSelectedQuiz(attempted[0]._id);
    } catch {}
  };

  const fetchQuizLeaderboard = async (quizId) => {
    setLoading(true);
    try {
      const res = await leaderboardAPI.getByQuiz(quizId);
      setQuizLeaderboard(res.data.leaderboard);
    } catch { toast.error('Failed to load quiz leaderboard'); }
    finally { setLoading(false); }
  };

  const data = tab === 'global' ? global : quizLeaderboard;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Leaderboard 🏆</h1>
        <p className="text-gray-400 mt-1">See how you rank against others</p>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-white/5 p-1 w-fit">
        {['global', 'quiz'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all capitalize ${
              tab === t ? 'bg-primary-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
            }`}
          >
            {t === 'global' ? '🌍 Global' : '📝 By Quiz'}
          </button>
        ))}
      </div>

      {/* Quiz Selector */}
      {tab === 'quiz' && (
        <select
          value={selectedQuiz}
          onChange={e => setSelectedQuiz(e.target.value)}
          className="input-field max-w-xs"
        >
          {quizzes.length === 0 && <option>No attempted quizzes</option>}
          {quizzes.map(q => (
            <option key={q._id} value={q._id}>{q.title}</option>
          ))}
        </select>
      )}

      {/* Top 3 Podium */}
      {!loading && data.length >= 3 && (
        <div className="flex items-end justify-center gap-4 py-6">
          {/* 2nd */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 bg-gradient-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center text-2xl font-bold text-white">
              {data[1]?.user?.name?.charAt(0)}
            </div>
            <div className="glass rounded-xl px-4 py-3 text-center w-28 h-20 flex flex-col justify-end">
              <p className="text-white font-semibold text-xs truncate">{data[1]?.user?.name}</p>
              <p className="text-gray-400 text-xs">{data[1]?.totalScore || data[1]?.score} pts</p>
            </div>
            <span className="text-3xl">🥈</span>
          </motion.div>

          {/* 1st */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-2">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center text-3xl font-bold text-white shadow-xl shadow-amber-500/30">
              {data[0]?.user?.name?.charAt(0)}
            </div>
            <div className="glass rounded-xl px-4 py-3 text-center w-32 h-24 flex flex-col justify-end border border-amber-500/30">
              <p className="text-white font-semibold text-sm truncate">{data[0]?.user?.name}</p>
              <p className="text-amber-400 font-bold text-sm">{data[0]?.totalScore || data[0]?.score} pts</p>
            </div>
            <span className="text-4xl">🥇</span>
          </motion.div>

          {/* 3rd */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-700 to-amber-900 rounded-full flex items-center justify-center text-2xl font-bold text-white">
              {data[2]?.user?.name?.charAt(0)}
            </div>
            <div className="glass rounded-xl px-4 py-3 text-center w-28 h-16 flex flex-col justify-end">
              <p className="text-white font-semibold text-xs truncate">{data[2]?.user?.name}</p>
              <p className="text-gray-400 text-xs">{data[2]?.totalScore || data[2]?.score} pts</p>
            </div>
            <span className="text-3xl">🥉</span>
          </motion.div>
        </div>
      )}

      {/* Full Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-6 py-4 text-gray-400 text-sm font-semibold">Rank</th>
                <th className="text-left px-6 py-4 text-gray-400 text-sm font-semibold">Student</th>
                <th className="text-right px-6 py-4 text-gray-400 text-sm font-semibold">Score</th>
                {tab === 'global' ? (
                  <>
                    <th className="text-right px-6 py-4 text-gray-400 text-sm font-semibold hidden md:table-cell">Quizzes</th>
                    <th className="text-right px-6 py-4 text-gray-400 text-sm font-semibold hidden md:table-cell">Avg%</th>
                  </>
                ) : (
                  <>
                    <th className="text-right px-6 py-4 text-gray-400 text-sm font-semibold hidden md:table-cell">%</th>
                    <th className="text-right px-6 py-4 text-gray-400 text-sm font-semibold hidden md:table-cell">Time</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-white/5">
                    <td colSpan={5} className="px-6 py-4">
                      <div className="h-6 bg-white/5 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-16 text-gray-400">
                    No entries yet. Be the first! 🚀
                  </td>
                </tr>
              ) : (
                data.map((entry, i) => {
                  const isMe = entry.user?._id === user?._id;
                  const formatT = (s) => s ? `${Math.floor(s/60)}m${s%60}s` : '-';
                  return (
                    <motion.tr
                      key={entry._id || i}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className={`border-b border-white/5 transition-colors ${
                        isMe ? 'bg-primary-600/10 border-primary-500/20' : 'hover:bg-white/3'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <RankBadge rank={entry.rank || i + 1} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm ${
                            isMe ? 'bg-gradient-to-br from-primary-500 to-accent-500' : 'bg-gray-700'
                          }`}>
                            {entry.user?.name?.charAt(0)}
                          </div>
                          <div>
                            <p className={`font-semibold text-sm ${isMe ? 'text-primary-400' : 'text-white'}`}>
                              {entry.user?.name} {isMe && '(You)'}
                            </p>
                            <p className="text-gray-500 text-xs">{entry.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-amber-400">
                        {entry.totalScore ?? entry.score}
                      </td>
                      {tab === 'global' ? (
                        <>
                          <td className="px-6 py-4 text-right text-gray-300 hidden md:table-cell">{entry.quizzesAttempted}</td>
                          <td className="px-6 py-4 text-right text-gray-300 hidden md:table-cell">{entry.averageScore}%</td>
                        </>
                      ) : (
                        <>
                          <td className="px-6 py-4 text-right text-gray-300 hidden md:table-cell">{entry.percentage?.toFixed(1)}%</td>
                          <td className="px-6 py-4 text-right text-gray-300 hidden md:table-cell">{formatT(entry.timeTaken)}</td>
                        </>
                      )}
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
