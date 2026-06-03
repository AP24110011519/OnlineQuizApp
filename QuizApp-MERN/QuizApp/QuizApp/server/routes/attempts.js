const express = require('express');
const router = express.Router();

const Attempt = require('../models/Attempt'); // ✅ ADD THIS

const {
  startAttempt,
  saveAnswer,
  submitAttempt,
  getAttemptResult,
  getMyAttempts
} = require('../controllers/attemptController');

const { protect, authorize } = require('../middleware/auth');

router.get('/my', protect, authorize('student'), getMyAttempts);
router.post('/start/:quizId', protect, authorize('student'), startAttempt);
router.patch('/:id/answer', protect, authorize('student'), saveAnswer);
router.post('/:id/submit', protect, authorize('student'), submitAttempt);

router.get('/:id/result', async (req, res) => {
  try {
    const attempt = await Attempt.findById(req.params.id)
      .populate('quiz')
      .populate('answers.question');

    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    res.json({
      attempt,
      rank: null
    });

  } catch (error) {
    console.error("❌ RESULT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;