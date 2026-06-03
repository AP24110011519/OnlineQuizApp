import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { questionAPI, quizAPI } from '../utils/api';
import toast from 'react-hot-toast';

const emptyQuestion = {
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  explanation: '',
  marks: 1,
  difficulty: 'medium'
};

const QuestionModal = ({ question, quizId, onClose, onSave }) => {
  const [form, setForm] = useState(question || emptyQuestion);
  const [saving, setSaving] = useState(false);

  const handleOptionChange = (idx, value) => {
    const opts = [...form.options];
    opts[idx] = value;
    setForm(prev => ({ ...prev, options: opts }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.options.some(o => !o.trim())) {
      toast.error('All 4 options are required');
      return;
    }
    setSaving(true);
    try {
      if (question?._id) {
        await questionAPI.update(question._id, form);
        toast.success('Question updated!');
      } else {
        await questionAPI.add(quizId, form);
        toast.success('Question added!');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="glass border border-white/20 rounded-2xl p-8 w-full max-w-2xl my-4"
      >
        <h2 className="font-display text-2xl font-bold text-white mb-6">
          {question?._id ? '✏️ Edit Question' : '➕ Add Question'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Question Text *</label>
            <textarea
              value={form.questionText}
              onChange={e => setForm(p => ({ ...p, questionText: e.target.value }))}
              required rows={3} placeholder="Enter the question..."
              className="input-field resize-none"
            />
          </div>

          {/* Options */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Options * <span className="text-gray-500">(click radio to set correct answer)</span>
            </label>
            <div className="space-y-2">
              {form.options.map((opt, idx) => (
                <div key={idx} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  form.correctAnswer === idx
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-white/10 bg-white/5'
                }`}>
                  <input
                    type="radio"
                    name="correctAnswer"
                    checked={form.correctAnswer === idx}
                    onChange={() => setForm(p => ({ ...p, correctAnswer: idx }))}
                    className="accent-emerald-500 w-4 h-4 cursor-pointer flex-shrink-0"
                  />
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    form.correctAnswer === idx
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white/10 text-gray-400'
                  }`}>
                    {['A', 'B', 'C', 'D'][idx]}
                  </span>
                  <input
                    value={opt}
                    onChange={e => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${['A', 'B', 'C', 'D'][idx]}`}
                    required
                    className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-sm"
                  />
                  {form.correctAnswer === idx && (
                    <span className="text-emerald-400 text-xs font-semibold flex-shrink-0">✓ Correct</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Marks</label>
              <input type="number" value={form.marks}
                onChange={e => setForm(p => ({ ...p, marks: Number(e.target.value) }))}
                min={1} max={10} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Difficulty</label>
              <select value={form.difficulty}
                onChange={e => setForm(p => ({ ...p, difficulty: e.target.value }))}
                className="input-field">
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Explanation (optional)</label>
            <textarea value={form.explanation}
              onChange={e => setForm(p => ({ ...p, explanation: e.target.value }))}
              rows={2} placeholder="Explain why the correct answer is right..."
              className="input-field resize-none" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : question?._id ? 'Update Question' : 'Add Question'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

const AdminQuestionManager = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => { fetchData(); }, [quizId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [quizRes, questionsRes] = await Promise.all([
        quizAPI.getById(quizId),
        questionAPI.getByQuiz(quizId)
      ]);
      setQuiz(quizRes.data.quiz);
      setQuestions(questionsRes.data.questions);
    } catch { toast.error('Failed to load quiz data'); }
    finally { setLoading(false); }
  };

  const handleDelete = async (questionId) => {
    try {
      await questionAPI.delete(questionId);
      toast.success('Question deleted');
      setDeleteConfirm(null);
      fetchData();
    } catch { toast.error('Failed to delete question'); }
  };

  const diffColor = { easy: 'badge-easy', medium: 'badge-medium', hard: 'badge-hard' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        <button onClick={() => navigate('/admin/quizzes')}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-300 transition-colors">
          ← Back
        </button>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold text-white">
            {quiz?.title || 'Questions'}
          </h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {questions.length} questions • {quiz?.duration} min • {quiz?.category}
          </p>
        </div>
        <button onClick={() => setModal('create')} className="btn-primary">
          + Add Question
        </button>
      </div>

      {/* Stats Row */}
      {!loading && (
        <div className="flex gap-4 flex-wrap">
          {['easy', 'medium', 'hard'].map(d => {
            const count = questions.filter(q => q.difficulty === d).length;
            return (
              <div key={d} className={`glass rounded-xl px-4 py-2 border ${
                d === 'easy' ? 'border-emerald-500/20' : d === 'medium' ? 'border-amber-500/20' : 'border-red-500/20'
              }`}>
                <span className={diffColor[d]}>{d}</span>
                <span className="text-white font-bold ml-2">{count}</span>
              </div>
            );
          })}
          <div className="glass rounded-xl px-4 py-2 border border-primary-500/20">
            <span className="text-gray-400 text-sm">Total Marks:</span>
            <span className="text-primary-400 font-bold ml-2">
              {questions.reduce((s, q) => s + (q.marks || 1), 0)}
            </span>
          </div>
        </div>
      )}

      {/* Questions List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-32 animate-pulse bg-white/5" />
          ))}
        </div>
      ) : questions.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-6xl mb-4">📝</p>
          <p className="text-gray-400 text-lg">No questions yet</p>
          <p className="text-gray-500 text-sm mt-2 mb-6">Add your first MCQ question to get started</p>
          <button onClick={() => setModal('create')} className="btn-primary">
            + Add First Question
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, i) => (
            <motion.div
              key={q._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="card border border-white/10 hover:border-white/20 transition-all"
            >
              <div className="flex items-start gap-4">
                {/* Number Badge */}
                <span className="w-9 h-9 bg-primary-600/20 border border-primary-500/30 rounded-xl flex items-center justify-center text-primary-400 font-bold text-sm flex-shrink-0">
                  {i + 1}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={diffColor[q.difficulty] || 'badge-medium'}>{q.difficulty}</span>
                    <span className="badge bg-gray-700/50 text-gray-300 border border-gray-600/30">
                      {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                    </span>
                  </div>
                  <p className="text-white font-medium mb-3">{q.questionText}</p>

                  {/* Options Preview */}
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt, idx) => (
                      <div key={idx} className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                        idx === q.correctAnswer
                          ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                          : 'bg-white/5 text-gray-400'
                      }`}>
                        <span className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          idx === q.correctAnswer ? 'bg-emerald-500 text-white' : 'bg-white/10 text-gray-500'
                        }`}>
                          {['A', 'B', 'C', 'D'][idx]}
                        </span>
                        <span className="truncate">{opt}</span>
                        {idx === q.correctAnswer && <span className="ml-auto flex-shrink-0">✓</span>}
                      </div>
                    ))}
                  </div>

                  {q.explanation && (
                    <p className="mt-3 text-xs text-gray-500 bg-white/5 rounded-lg p-2">
                      💡 {q.explanation}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button
                    onClick={() => setModal(q)}
                    className="p-2 rounded-lg bg-white/10 text-gray-300 hover:bg-white/20 transition-colors"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(q)}
                    className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {modal && (
          <QuestionModal
            question={modal === 'create' ? null : modal}
            quizId={quizId}
            onClose={() => setModal(null)}
            onSave={() => { setModal(null); fetchData(); }}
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
              className="glass border border-red-500/30 rounded-2xl p-8 max-w-sm w-full"
            >
              <h3 className="font-display text-xl font-bold text-white mb-2">Delete Question?</h3>
              <p className="text-gray-400 mb-6 text-sm line-clamp-2">
                "{deleteConfirm.questionText}"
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

export default AdminQuestionManager;
