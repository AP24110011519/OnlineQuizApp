const express = require('express');
const router = express.Router();
const {
  getQuizzes, getQuiz, createQuiz, updateQuiz,
  deleteQuiz, togglePublish, getQuizAttempts
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/auth');
const { validateQuiz } = require('../middleware/validate');

router.get('/', protect, getQuizzes);
router.get('/:id', protect, getQuiz);
router.post('/', protect, authorize('admin'), validateQuiz, createQuiz);
router.put('/:id', protect, authorize('admin'), validateQuiz, updateQuiz);
router.delete('/:id', protect, authorize('admin'), deleteQuiz);
router.patch('/:id/publish', protect, authorize('admin'), togglePublish);
router.get('/:id/attempts', protect, authorize('admin'), getQuizAttempts);

module.exports = router;
