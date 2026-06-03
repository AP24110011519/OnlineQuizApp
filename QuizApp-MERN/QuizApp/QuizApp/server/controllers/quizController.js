const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

// @desc    Get all quizzes
// @route   GET /api/quizzes
// @access  Private
const getQuizzes = async (req, res, next) => {
  try {
    const { category, difficulty, search } = req.query;
    let query = {};

    if (req.user.role === 'student') {
      query.isPublished = true;
    }

    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;
    if (search) query.title = { $regex: search, $options: 'i' };

    const quizzes = await Quiz.find(query)
      .populate('createdBy', 'name')
      .populate('questions', '_id')
      .sort({ createdAt: -1 });

    // For students, check if they've already attempted
    let quizzesWithStatus = quizzes;
    if (req.user.role === 'student') {
      const attempts = await Attempt.find({
        user: req.user.id,
        status: { $in: ['completed', 'timed-out'] }
      }).select('quiz');
      const attemptedQuizIds = attempts.map(a => a.quiz.toString());

      quizzesWithStatus = quizzes.map(q => ({
        ...q.toJSON(),
        attempted: attemptedQuizIds.includes(q._id.toString())
      }));
    }

    res.json({ success: true, count: quizzes.length, quizzes: quizzesWithStatus });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single quiz
// @route   GET /api/quizzes/:id
// @access  Private
const getQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('createdBy', 'name')
      .populate('questions');

    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    if (req.user.role === 'student' && !quiz.isPublished) {
      return res.status(403).json({ success: false, message: 'Quiz is not available.' });
    }

    // Randomize questions if enabled (for students only)
    let quizData = quiz.toJSON();
    if (req.user.role === 'student' && quiz.randomizeQuestions) {
      quizData.questions = [...quizData.questions].sort(() => Math.random() - 0.5);
    }

    // Don't send correctAnswer to students
    if (req.user.role === 'student') {
      quizData.questions = quizData.questions.map(q => {
        const { correctAnswer, explanation, ...rest } = q;
        return rest;
      });
    }

    res.json({ success: true, quiz: quizData });
  } catch (error) {
    next(error);
  }
};

// @desc    Create quiz
// @route   POST /api/quizzes
// @access  Admin
const createQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, message: 'Quiz created successfully.', quiz });
  } catch (error) {
    next(error);
  }
};

// @desc    Update quiz
// @route   PUT /api/quizzes/:id
// @access  Admin
const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    res.json({ success: true, message: 'Quiz updated.', quiz });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete quiz
// @route   DELETE /api/quizzes/:id
// @access  Admin
const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    // Delete all questions and attempts associated
    await Question.deleteMany({ quiz: req.params.id });
    await Attempt.deleteMany({ quiz: req.params.id });
    await quiz.deleteOne();

    res.json({ success: true, message: 'Quiz and all related data deleted.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Publish/unpublish quiz
// @route   PATCH /api/quizzes/:id/publish
// @access  Admin
const togglePublish = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    if (!quiz.isPublished && quiz.questions.length === 0) {
      return res.status(400).json({ success: false, message: 'Add questions before publishing.' });
    }

    quiz.isPublished = !quiz.isPublished;
    await quiz.save();

    res.json({
      success: true,
      message: `Quiz ${quiz.isPublished ? 'published' : 'unpublished'} successfully.`,
      quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get quiz attempts (Admin)
// @route   GET /api/quizzes/:id/attempts
// @access  Admin
const getQuizAttempts = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({ quiz: req.params.id, status: { $in: ['completed', 'timed-out'] } })
      .populate('user', 'name email')
      .sort({ score: -1, timeTaken: 1 });

    res.json({ success: true, count: attempts.length, attempts });
  } catch (error) {
    next(error);
  }
};

module.exports = { getQuizzes, getQuiz, createQuiz, updateQuiz, deleteQuiz, togglePublish, getQuizAttempts };
