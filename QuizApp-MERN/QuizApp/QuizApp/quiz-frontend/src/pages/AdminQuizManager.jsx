import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { quizAPI } from '../utils/api';
import toast from 'react-hot-toast';

const CATEGORIES = ['General Knowledge', 'Science', 'Mathematics', 'History', 'Technology', 'Sports', 'Geography', 'Literature', 'Other'];

const emptyForm = {
  title: '', description: '', category: 'General Knowledge',
  duration: 10, difficulty: 'medium', passingScore: 50,
  negativeMarking: false, negativeMarkValue: 0.25, randomizeQuestions: true
};

const QuizModal = ({ quiz, onClose, onSave }) => {
  const [form, setForm] = useState(quiz || emptyForm);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (quiz?._id) {
        await quizAPI.update(quiz._id, form);
        toast.success('Quiz updated!');
      } else {
        await quizAPI.create(form);
        toast.success('Quiz created!');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save quiz');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="glass border border-white/20 rounded-2xl p-8 w-full max-w-2xl my-4"
      >
        <h2 className="font-display text-2xl font-bold text-white mb-6">
          {quiz?._id ? '✏️ Edit Quiz' : '➕ Create New Quiz'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Quiz Title *</label>
            <input name="title" value={form.title} onChange={handleChange} required
              placeholder="e.g. JavaScript Fundamentals" className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange}
              rows={3} placeholder="Brief description of this quiz..." className="input-field resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Category *</label>
              <select name="category" value={form.category} onChange={handleChange} className="input-field-category">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Difficulty</label>
              <select name="difficulty" value={form.difficulty} onChange={handleChange} className="input-field">
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Duration (minutes) *</label>
              <input name="duration" type="number" value={form.duration} onChange={handleChange}
                min={1} max={180} required className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Passing Score (%)</label>
              <input name="passingScore" type="number" value={form.passingScore} onChange={handleChange}
                min={0} max={100} className="input-field" />
            </div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="negativeMarking" checked={form.negativeMarking} onChange={handleChange}
                className="w-4 h-4 rounded accent-primary-500" />
              <span className="text-sm text-gray-300">Negative Marking (-{form.negativeMarkValue})</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="randomizeQuestions" checked={form.randomizeQuestions} onChange={handleChange}
                className="w-4 h-4 rounded accent-primary-500" />
              <span className="text-sm text-gray-300">Randomize Questions</span>
            </label>
          </div>
          {form.negativeMarking && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Negative Mark Value</label>
              <input name="negativeMarkValue" type="number" step="0.25" value={form.negativeMarkValue}
                onChange={handleChange} min={0.25} max={1} className="input-field" />
            </div>
          )}
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : quiz?._id ? 'Update Quiz' : 'Create Quiz'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

const AdminQuizManager = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | quiz object
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => { fetchQuizzes(); }, []);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const res = await quizAPI.getAll();
      setQuizzes(res.data.quizzes);
    } catch { toast.error('Failed to load quizzes'); }
    finally { setLoading(false); }
  };

  const handleTogglePublish = async (quiz) => {
    try {
      await quizAPI.togglePublish(quiz._id);
      toast.success(`Quiz ${quiz.isPublished ? 'unpublished' : 'published'}!`);
      fetchQuizzes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  const handleDelete = async (quizId) => {
    try {
      await quizAPI.delete(quizId);
      toast.success('Quiz deleted');
      setDeleteConfirm(null);
      fetchQuizzes();
    } catch { toast.error('Failed to delete'); }
  };

  const filtered = quizzes.filter(q =>
    !search || q.title.toLowerCase().includes(search.toLowerCase())
  );

  const diffColor = { easy: 'badge-easy', medium: 'badge-medium', hard: 'badge-hard' };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Manage Quizzes</h1>
          <p className="text-gray-400 mt-1">{quizzes.length} quizzes total</p>
        </div>
        <button onClick={() => setModal('create')} className="btn-primary">+ New Quiz</button>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="🔍 Search quizzes..."
        className="input-field max-w-sm"
      />

      {/* Quiz Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                {['Quiz', 'Category', 'Questions', 'Duration', 'Attempts', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-4 text-gray-400 text-sm font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i} className="border-b border-white/5">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-5 bg-white/5 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-gray-400">
                    No quizzes found. Create your first quiz!
                  </td>
                </tr>
              ) : (
                filtered.map((quiz, i) => (
                  <motion.tr
                    key={quiz._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-white/5 hover:bg-white/3 transition-colors"
                  >
                    <td className="px-4 py-4">
                      <div className="max-w-xs">
                        <p className="text-white font-medium text-sm truncate">{quiz.title}</p>
                        <span className={diffColor[quiz.difficulty] || 'badge-medium'}>{quiz.difficulty}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-gray-300 text-sm whitespace-nowrap">{quiz.category}</td>
                    <td className="px-4 py-4 text-gray-300 text-sm">{quiz.questions?.length || 0}</td>
                    <td className="px-4 py-4 text-gray-300 text-sm whitespace-nowrap">{quiz.duration} min</td>
                    <td className="px-4 py-4 text-gray-300 text-sm">{quiz.totalAttempts}</td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() => handleTogglePublish(quiz)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                          quiz.isPublished
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                            : 'bg-gray-500/20 text-gray-400 border border-gray-500/30 hover:bg-gray-500/30'
                        }`}
                      >
                        {quiz.isPublished ? '● Live' : '○ Draft'}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/admin/quizzes/${quiz._id}/questions`)}
                          title="Manage Questions"
                          className="p-2 rounded-lg bg-primary-500/20 text-primary-400 hover:bg-primary-500/30 transition-colors text-sm"
                        >
                          📝
                        </button>
                        <button
                          onClick={() => setModal(quiz)}
                          title="Edit Quiz"
                          className="p-2 rounded-lg bg-white/10 text-gray-300 hover:bg-white/20 transition-colors text-sm"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(quiz)}
                          title="Delete Quiz"
                          className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-sm"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {modal && (
          <QuizModal
            quiz={modal === 'create' ? null : modal}
            onClose={() => setModal(null)}
            onSave={() => { setModal(null); fetchQuizzes(); }}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirm Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass border border-red-500/30 rounded-2xl p-8 max-w-md w-full"
            >
              <h3 className="font-display text-2xl font-bold text-white mb-2">Delete Quiz?</h3>
              <p className="text-gray-400 mb-6">
                Delete <strong className="text-white">"{deleteConfirm.title}"</strong>? This will also remove all questions and attempt history. This cannot be undone.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={() => handleDelete(deleteConfirm._id)} className="btn-danger flex-1">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminQuizManager;
