const express = require('express');
const router = express.Router();
const { getQuizLeaderboard, getGlobalLeaderboard, getMyRank } = require('../controllers/leaderboardController');
const { protect } = require('../middleware/auth');

router.get('/global', protect, getGlobalLeaderboard);
router.get('/quiz/:quizId', protect, getQuizLeaderboard);
router.get('/quiz/:quizId/my-rank', protect, getMyRank);

module.exports = router;
