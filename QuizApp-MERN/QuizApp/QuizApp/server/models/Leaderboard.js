const mongoose = require('mongoose');

const leaderboardSchema = new mongoose.Schema({
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  attempt: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Attempt',
    required: true
  },
  score: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    required: true
  },
  timeTaken: {
    type: Number,
    required: true
  },
  rank: {
    type: Number
  }
}, { timestamps: true });

leaderboardSchema.index({ quiz: 1, score: -1, timeTaken: 1 });
leaderboardSchema.index({ quiz: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Leaderboard', leaderboardSchema);
