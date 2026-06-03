const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  answers: [{
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    selectedAnswer: { type: Number, default: -1 }, // -1 = unanswered
    isCorrect: { type: Boolean, default: false },
    timeTaken: { type: Number, default: 0 } // seconds
  }],
  score: {
    type: Number,
    default: 0
  },
  totalMarks: {
    type: Number,
    default: 0
  },
  percentage: {
    type: Number,
    default: 0
  },
  passed: {
    type: Boolean,
    default: false
  },
  timeTaken: {
    type: Number, // total seconds taken
    default: 0
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  status: {
    type: String,
    enum: ['in-progress', 'completed', 'timed-out', 'abandoned'],
    default: 'in-progress'
  },
  tabSwitchCount: {
    type: Number,
    default: 0
  },
  accuracy: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

// Prevent duplicate attempts (one at a time)
attemptSchema.index({ user: 1, quiz: 1, status: 1 });

// Calculate results before saving
attemptSchema.pre('save', function (next) {
  if (this.status === 'completed' || this.status === 'timed-out') {
    const answered = this.answers.filter(a => a.selectedAnswer !== -1);
    const correct = this.answers.filter(a => a.isCorrect).length;
    this.accuracy = answered.length > 0
      ? parseFloat((correct / answered.length * 100).toFixed(2))
      : 0;
    if (this.totalMarks > 0) {
      this.percentage = parseFloat((this.score / this.totalMarks * 100).toFixed(2));
    }
  }
  next();
});

module.exports = mongoose.model('Attempt', attemptSchema);
