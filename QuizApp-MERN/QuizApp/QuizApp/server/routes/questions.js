const express = require('express');
const router = express.Router();
const { getQuestions, addQuestion, updateQuestion, deleteQuestion } = require('../controllers/questionController');
const { protect, authorize } = require('../middleware/auth');
const { validateQuestion } = require('../middleware/validate');

router.get('/quiz/:quizId', protect, authorize('admin'), getQuestions);
router.post('/quiz/:quizId', protect, authorize('admin'), validateQuestion, addQuestion);
router.put('/:id', protect, authorize('admin'), validateQuestion, updateQuestion);
router.delete('/:id', protect, authorize('admin'), deleteQuestion);

module.exports = router;
