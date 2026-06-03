const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Leaderboard = require('../models/Leaderboard');
const User = require('../models/User');

// @desc    Start a quiz attempt
// @route   POST /api/attempts/start/:quizId
// @access  Student
const startAttempt = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).populate('questions');

    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });
    if (!quiz.isPublished) return res.status(403).json({ success: false, message: 'Quiz is not available.' });

    // Check for existing in-progress attempt
    const existing = await Attempt.findOne({
      user: req.user.id,
      quiz: quiz._id,
      status: 'in-progress'
    });

    if (existing) {
      // Check if it's still valid time-wise
      const elapsed = (Date.now() - existing.startTime.getTime()) / 1000;
      const durationSeconds = quiz.duration * 60;

      if (elapsed >= durationSeconds) {
        // Auto-expire the old attempt
        existing.status = 'timed-out';
        existing.endTime = new Date();
        await existing.save();
      } else {
        return res.json({
          success: true,
          message: 'Resuming existing attempt.',
          attempt: existing,
          timeRemaining: Math.floor(durationSeconds - elapsed)
        });
      }
    }

    // Check if already completed
    const completed = await Attempt.findOne({
      user: req.user.id,
      quiz: quiz._id,
      status: { $in: ['completed', 'timed-out'] }
    });

    if (completed) {
      return res.status(400).json({ success: false, message: 'You have already attempted this quiz.' });
    }

    // Randomize questions
    let questionIds = quiz.questions.map(q => q._id);
    if (quiz.randomizeQuestions) {
      questionIds = questionIds.sort(() => Math.random() - 0.5);
    }

    const attempt = await Attempt.create({
      user: req.user.id,
      quiz: quiz._id,
      answers: questionIds.map(qId => ({ question: qId, selectedAnswer: -1 })),
      startTime: new Date(),
      totalMarks: questionIds.length
    });

    await attempt.populate('answers.question', 'questionText options marks');

    res.status(201).json({
      success: true,
      message: 'Quiz started!',
      attempt,
      timeRemaining: quiz.duration * 60
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save answer for a question
// @route   PATCH /api/attempts/:id/answer
// @access  Student
const saveAnswer = async (req, res, next) => {
  try {
    const { questionId, selectedAnswer, timeTaken } = req.body;
    const attempt = await Attempt.findById(req.params.id);

    if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found.' });
    if (attempt.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    if (attempt.status !== 'in-progress') {
      return res.status(400).json({ success: false, message: 'Attempt already completed.' });
    }

    // Validate time
    const quiz = await Quiz.findById(attempt.quiz);
    const elapsed = (Date.now() - attempt.startTime.getTime()) / 1000;
    if (elapsed > quiz.duration * 60 + 10) { // 10 second grace period
      attempt.status = 'timed-out';
      attempt.endTime = new Date();
      await attempt.save();
      return res.status(400).json({ success: false, message: 'Time is up! Quiz auto-submitted.' });
    }

    // Find and update the answer
    const answerIndex = attempt.answers.findIndex(
      a => a.question.toString() === questionId
    );

    if (answerIndex === -1) {
      return res.status(400).json({ success: false, message: 'Question not found in attempt.' });
    }

    attempt.answers[answerIndex].selectedAnswer = selectedAnswer;
    attempt.answers[answerIndex].timeTaken = timeTaken || 0;
    await attempt.save();

    res.json({ success: true, message: 'Answer saved.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit attempt
// @route   POST /api/attempts/:id/submit
// @access  Student
const submitAttempt = async (req, res, next) => {
  try {
    const { tabSwitchCount } = req.body;
    const attempt = await Attempt.findById(req.params.id).populate('answers.question');

    if (!attempt) return res.status(404).json({ success: false, message: 'Attempt not found.' });
    if (attempt.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    if (attempt.status !== 'in-progress') {
      return res.status(400).json({ success: false, message: 'Attempt already submitted.' });
    }

    const quiz = await Quiz.findById(attempt.quiz);

    // Calculate score
    let score = 0;
    const processedAnswers = attempt.answers.map(ans => {
      if (!ans.question) return ans;

      const isCorrect = ans.selectedAnswer === ans.question.correctAnswer;
      let points = 0;

      if (ans.selectedAnswer !== -1) {
        if (isCorrect) {
          points = ans.question.marks || 1;
          score += points;
        } else if (quiz.negativeMarking) {
          points = -(quiz.negativeMarkValue || 0.25);
          score += points;
        }
      }

      return {
        ...ans.toObject(),
        isCorrect,
        marks: points
      };
    });

    score = Math.max(0, score); // Ensure non-negative
    const totalMarks = attempt.answers.reduce((sum, a) => sum + (a.question?.marks || 1), 0);
    const timeTaken = Math.floor((Date.now() - attempt.startTime.getTime()) / 1000);
    const percentage = totalMarks > 0 ? parseFloat((score / totalMarks * 100).toFixed(2)) : 0;

    attempt.answers = processedAnswers;
    attempt.score = score;
    attempt.totalMarks = totalMarks;
    attempt.timeTaken = timeTaken;
    attempt.endTime = new Date();
    attempt.status = 'completed';
    attempt.tabSwitchCount = tabSwitchCount || 0;
    attempt.passed = percentage >= (quiz.passingScore || 50);
    await attempt.save();

    // Update quiz attempt count
    await Quiz.findByIdAndUpdate(quiz._id, { $inc: { totalAttempts: 1 } });

    // Update user stats
    const user = await User.findById(req.user.id);
    await user.updateStats(score);

    // Update leaderboard (upsert - keep best score)
    const existingEntry = await Leaderboard.findOne({ quiz: quiz._id, user: req.user.id });
    if (!existingEntry || score > existingEntry.score ||
      (score === existingEntry.score && timeTaken < existingEntry.timeTaken)) {
      await Leaderboard.findOneAndUpdate(
        { quiz: quiz._id, user: req.user.id },
        { attempt: attempt._id, score, percentage, timeTaken },
        { upsert: true, new: true }
      );
    }

    // Recalculate ranks for this quiz
    const leaderboard = await Leaderboard.find({ quiz: quiz._id }).sort({ score: -1, timeTaken: 1 });
    for (let i = 0; i < leaderboard.length; i++) {
      leaderboard[i].rank = i + 1;
      await leaderboard[i].save();
    }

    res.json({
      success: true,
      message: 'Quiz submitted successfully!',
      result: {
        score,
        totalMarks,
        percentage,
        passed: attempt.passed,
        timeTaken,
        correctAnswers: processedAnswers.filter(a => a.isCorrect).length,
        wrongAnswers: processedAnswers.filter(a => !a.isCorrect && a.selectedAnswer !== -1).length,
        unanswered: processedAnswers.filter(a => a.selectedAnswer === -1).length,
        tabSwitchCount: attempt.tabSwitchCount,
        attemptId: attempt._id
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attempt result
// @route   GET /api/attempts/:id/result
// @access  Private
const getAttemptResult = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id)
      .populate('quiz', 'title category difficulty passingScore negativeMarking')
      .populate({
        path: 'answers.question',
        select: 'questionText options correctAnswer explanation marks'
      });

    if (!attempt) return res.status(404).json({ success: false, message: 'Result not found.' });

    // Students can only see their own results
    if (req.user.role === 'student' && attempt.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    // Get rank
    const rank = await Leaderboard.findOne({ quiz: attempt.quiz._id, user: attempt.user });

    res.json({ success: true, attempt, rank: rank?.rank || null });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my attempts
// @route   GET /api/attempts/my
// @access  Student
const getMyAttempts = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({
      user: req.user.id,
      status: { $in: ['completed', 'timed-out'] }
    })
      .populate('quiz', 'title category difficulty duration')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: attempts.length, attempts });
  } catch (error) {
    next(error);
  }
};

module.exports = { startAttempt, saveAnswer, submitAttempt, getAttemptResult, getMyAttempts };
