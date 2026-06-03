const Leaderboard = require('../models/Leaderboard');
const User = require('../models/User');

// @desc    Get leaderboard for a quiz
// @route   GET /api/leaderboard/quiz/:quizId
// @access  Private
const getQuizLeaderboard = async (req, res, next) => {
  try {
    const leaderboard = await Leaderboard.find({ quiz: req.params.quizId })
      .populate('user', 'name email')
      .sort({ score: -1, timeTaken: 1 })
      .limit(50);

    res.json({ success: true, count: leaderboard.length, leaderboard });
  } catch (error) {
    next(error);
  }
};

// @desc    Get global leaderboard (all quizzes)
// @route   GET /api/leaderboard/global
// @access  Private
const getGlobalLeaderboard = async (req, res, next) => {
  try {
    const users = await User.find({ role: 'student' })
      .select('name email totalScore quizzesAttempted averageScore')
      .sort({ totalScore: -1, averageScore: -1 })
      .limit(50);

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      user: { _id: user._id, name: user.name, email: user.email },
      totalScore: user.totalScore,
      quizzesAttempted: user.quizzesAttempted,
      averageScore: user.averageScore
    }));

    res.json({ success: true, count: leaderboard.length, leaderboard });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my rank in a quiz
// @route   GET /api/leaderboard/quiz/:quizId/my-rank
// @access  Student
const getMyRank = async (req, res, next) => {
  try {
    const entry = await Leaderboard.findOne({
      quiz: req.params.quizId,
      user: req.user.id
    });

    if (!entry) {
      return res.json({ success: true, rank: null, message: 'Not attempted yet.' });
    }

    res.json({ success: true, rank: entry.rank, score: entry.score, percentage: entry.percentage });
  } catch (error) {
    next(error);
  }
};

module.exports = { getQuizLeaderboard, getGlobalLeaderboard, getMyRank };
