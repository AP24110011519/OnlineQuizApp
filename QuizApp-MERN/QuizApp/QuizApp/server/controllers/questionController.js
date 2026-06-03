const Question = require('../models/Question');
const Quiz = require('../models/Quiz');

// @desc    Get questions for a quiz
// @route   GET /api/questions/quiz/:quizId
// @access  Admin
const getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find({ quiz: req.params.quizId });
    res.json({ success: true, count: questions.length, questions });
  } catch (error) {
    next(error);
  }
};

// @desc    Add question to quiz
// @route   POST /api/questions/quiz/:quizId
// @access  Admin
const addQuestion = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }

    const question = await Question.create({ ...req.body, quiz: req.params.quizId });

    // Add question to quiz's questions array
    quiz.questions.push(question._id);
    await quiz.save();

    res.status(201).json({ success: true, message: 'Question added.', question });
  } catch (error) {
    next(error);
  }
};

// @desc    Update question
// @route   PUT /api/questions/:id
// @access  Admin
const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }

    res.json({ success: true, message: 'Question updated.', question });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete question
// @route   DELETE /api/questions/:id
// @access  Admin
const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found.' });
    }

    // Remove from quiz's questions array
    await Quiz.findByIdAndUpdate(question.quiz, {
      $pull: { questions: question._id }
    });

    await question.deleteOne();

    res.json({ success: true, message: 'Question deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getQuestions, addQuestion, updateQuestion, deleteQuestion };
